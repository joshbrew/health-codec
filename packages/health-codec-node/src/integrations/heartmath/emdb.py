"""Owned read-only incremental SQLite extraction;stdlib only,canonical health-wire v1."""
import hashlib
import math
import os
import re
import sqlite3
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'transports' / 'process' / 'python'))
from declaration_abi import Failure
from health_wire import BigInt
from native_bridge import serve_native

# Digest of the one core schema's ordered name/kind pairs;not another column schema.
SCHEMA_SHA = '478364aab7976d3bb2048a947c103ee5e75726592d88b5a644ada772bf0b4766'


def integer(v, low, high):
    if not isinstance(v, int) or isinstance(v, bool) or not low <= v <= high:
        raise Failure('input')
    return int(v)


class Session:
    def __init__(self, o):
        self.con, self.blobs, self.report = None, {}, None
        self.range_calls = self.blob_bytes = self.max_range = self.text_bytes = 0
        self.sql_steps = self.operation_steps = self.client_reads = 0
        self.timeout = integer(o['timeoutMs'], 1, 120000) / 1000
        self.step_limit = integer(o['maxSqlSteps'], 1000, 10000000)
        self.max_bytes = integer(o['maxBlockBytes'], 1, 4194304)
        self.metadata_limit = integer(o['maxMetadataBytes'], 1, 262144)
        self.session_limit = integer(o['maxSessionBytes'], 1, 8589934592)
        self.deadline = time.monotonic() + self.timeout
        try:
            if sys.version_info < (3, 11) or not hasattr(sqlite3.Connection, 'blobopen'):
                raise Failure('backend-version')
            # Early3.11 builds narrowed blobopen row IDs. Probe actual signed64 support
            # in a separate in-memory database before touching the selected source.
            probe = sqlite3.connect(':memory:')
            try:
                probe.execute('CREATE TABLE probe(id INTEGER PRIMARY KEY,value BLOB)')
                for key in (-(1 << 63), (1 << 63)-1):
                    probe.execute('INSERT INTO probe VALUES(?,?)', (key, b'x'))
                    with probe.blobopen('probe', 'value', key, readonly=True) as b:
                        if b.read(1) != b'x':
                            raise Failure('backend-version')
            except (OverflowError, TypeError):
                raise Failure('backend-version')
            finally:
                probe.close()
            spec = o['schema']
            if type(spec) is not list or len(spec) != 35 or any(type(p) is not list or len(p) != 2 or not all(type(x) is str for x in p) for p in spec):
                raise Failure('input')
            if hashlib.sha256(';'.join(':'.join(p) for p in spec).encode('ascii')).hexdigest() != SCHEMA_SHA:
                raise Failure('metadata')
            self.spec = dict(spec)
            self.client = integer(o['clientRecId'], -(1 << 63), (1 << 63)-1)
            self.test = integer(o['testRecId'], -(1 << 63), (1 << 63)-1)
            p = Path(o['path'])
            if not p.is_absolute() or not p.is_file() or p.stat().st_size > integer(o['maxDatabaseBytes'], 1, 68719476736):
                raise Failure('input')
            # mode=ro must not create a missing database;no immutable=1/shared-cache bypass.
            self.con = sqlite3.connect(p.resolve().as_uri() + '?mode=ro&cache=private', uri=True, isolation_level=None, timeout=min(self.timeout, .25))
            self.con.setlimit(sqlite3.SQLITE_LIMIT_ATTACHED, 0)
            self.con.setlimit(sqlite3.SQLITE_LIMIT_COLUMN, 128)
            self.con.setlimit(sqlite3.SQLITE_LIMIT_SQL_LENGTH, 65536)
            self.con.set_progress_handler(self.progress, 1000)
            self.con.execute('PRAGMA query_only=ON')
            self.con.execute('PRAGMA trusted_schema=OFF')
            self.con.execute('PRAGMA mmap_size=0')
            self.con.execute('PRAGMA cache_size=-2048')
            self.con.execute('PRAGMA read_uncommitted=OFF')
            if self.con.execute('PRAGMA query_only').fetchone() != (1,) or self.con.execute('PRAGMA trusted_schema').fetchone() != (0,):
                raise Failure('backend-version')
            self.con.execute('BEGIN')
            self.encoding = {'UTF-8': 'utf-8', 'UTF-16le': 'utf-16-le', 'UTF-16be': 'utf-16-be'}.get(self.con.execute('PRAGMA encoding').fetchone()[0])
            if not self.encoding:
                raise Failure('unsupported')
            for table in ('VersionTable', 'PrimaryData'):
                found = self.con.execute('SELECT type,rootpage FROM main.sqlite_schema WHERE name=?', (table,)).fetchall()
                if len(found) != 1 or found[0][0] != 'table' or found[0][1] <= 0:
                    raise Failure('metadata')
            version_columns = self.con.execute('PRAGMA main.table_xinfo("VersionTable")').fetchall()
            if len(version_columns) != 1 or version_columns[0][1:3] != ('Version', 'INTEGER') or version_columns[0][6]:
                raise Failure('metadata')
            columns = self.con.execute('PRAGMA main.table_xinfo("PrimaryData")').fetchall()
            if len(columns) != 35 or {c[1] for c in columns} != set(self.spec):
                raise Failure('metadata')
            for c in columns:
                kind = self.spec[c[1]]
                declared = re.split(r'\s|\(', c[2].upper())[0]
                admitted = ('INTEGER',) if kind == 'integer' else ('TEXT',) if kind == 'text' else ('FLOAT', 'REAL', 'DOUBLE') if kind == 'real' else ('BLOB',)
                if declared not in admitted or c[6] or c[5] != (1 if c[1] == 'TestRecID' else 0) or c[1] == 'ClientRecID' and c[3] != 1:
                    raise Failure('metadata')
            self.con.set_authorizer(self.authorize)
            versions = self.con.execute('SELECT Version FROM main.VersionTable LIMIT 2').fetchall()
            if len(versions) != 1 or type(versions[0][0]) is not int or versions[0][0] != 9:
                raise Failure('unsupported')
            ids = self.con.execute('SELECT rowid,TestRecID,ClientRecID FROM main.PrimaryData WHERE TestRecID=? AND ClientRecID=? LIMIT 2', (self.test, self.client)).fetchall()
            if len(ids) != 1 or ids[0] != (self.test, self.test, self.client):
                raise Failure('ownership')
            # typeof only reads storage classes;TEXT/BLOB contents use incremental handles.
            types = self.con.execute('SELECT ' + ','.join('typeof("' + f + '")' for f in self.spec) + ' FROM main.PrimaryData WHERE rowid=?', (self.test,)).fetchone()
            row, total = {}, 0
            for (field, kind), storage in zip(self.spec.items(), types):
                if storage == 'null':
                    row[field] = None
                    continue
                if kind in ('u16', 'i32') and storage != 'blob' or kind == 'integer' and storage != 'integer' or kind == 'real' and storage not in ('integer', 'real') or kind == 'text' and storage != 'text':
                    raise Failure('format')
                if storage == 'text':
                    row[field] = self.text(field)
                elif storage == 'blob':
                    if kind not in ('u16', 'i32', 'opaque'):
                        raise Failure('format')
                    blob = self.con.blobopen('PrimaryData', field, self.test, readonly=True)
                    self.blobs[field] = blob
                    size = len(blob)
                    total += size
                    if total > self.session_limit or kind == 'u16' and size % 2 or kind == 'i32' and size % 4:
                        raise Failure('capacity' if total > self.session_limit else 'format')
                    row[field] = {'bytes': size}
                elif storage in ('integer', 'real'):
                    v = self.con.execute('SELECT "' + field + '" FROM main.PrimaryData WHERE rowid=?', (self.test,)).fetchone()[0]
                    if kind == 'real':
                        v = float(v)
                    elif type(v) is int:
                        v = BigInt(v)
                    if isinstance(v, float) and not math.isfinite(v):
                        raise Failure('format')
                    row[field] = v
                else:
                    raise Failure('format')
            if row['Endian'] not in (0, 1):
                raise Failure('unsupported')
            self.result = {'databaseVersion': BigInt(9), 'row': row, 'info': {
                'profile': 'emwave-db9-incremental', 'pythonVersion': '.'.join(map(str, sys.version_info[:3])), 'sqliteVersion': sqlite3.sqlite_version,
                'schemaSha256': SCHEMA_SHA, 'columns': 35, 'rowIdBits': 64, 'readOnly': True, 'snapshot': 'single-read-transaction', 'textEncoding': self.encoding,
                'testRecId': BigInt(self.test), 'clientRecId': BigInt(self.client), 'leaseMs': o['leaseMs']}}
        except Exception as e:
            error = e if isinstance(e, Failure) else Failure('format', getattr(e, 'sqlite_errorcode', None))
            error.cleanup_report = self.close()
            raise error

    def progress(self):
        self.operation_steps += 1000
        self.sql_steps += 1000
        return int(self.operation_steps > self.step_limit or time.monotonic() >= self.deadline)

    def authorize(self, action, first, second, database, origin):
        if action == sqlite3.SQLITE_READ:
            if first == 'Client':
                self.client_reads += 1
            return sqlite3.SQLITE_OK if database == 'main' and first in ('PrimaryData', 'VersionTable') and origin is None else sqlite3.SQLITE_DENY
        if action == sqlite3.SQLITE_SELECT:
            return sqlite3.SQLITE_OK
        if action == sqlite3.SQLITE_FUNCTION and second == 'typeof':
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY

    def text(self, field):
        with self.con.blobopen('PrimaryData', field, self.test, readonly=True) as blob:
            if len(blob) > 2 * (self.metadata_limit - self.text_bytes):
                raise Failure('capacity')
            value = blob.read(len(blob)).decode(self.encoding, errors='strict')
        self.text_bytes += len(value.encode('utf-8'))
        if self.text_bytes > self.metadata_limit:
            raise Failure('capacity')
        return value

    def command(self, method, args=None):
        self.operation_steps = 0
        self.deadline = time.monotonic() + self.timeout
        if method == 'stats':
            return {'rangeCalls': self.range_calls, 'blobBytesRead': self.blob_bytes, 'maxRangeBytes': self.max_range,
                    'openBlobHandles': len(self.blobs), 'sqlSteps': self.sql_steps, 'clientReadAttempts': self.client_reads, 'metadataUtf8Bytes': self.text_bytes}
        if method != 'ranges' or type(args) is not dict or set(args) != {'requests'} or type(args['requests']) is not list or not 1 <= len(args['requests']) <= 11:
            raise Failure('input')
        plan, total, seen = [], 0, set()
        for r in args['requests']:
            if type(r) is not dict or set(r) != {'field', 'offset', 'length'} or r['field'] not in self.blobs or r['field'] in seen:
                raise Failure('input')
            field = r['field']
            offset = integer(r['offset'], 0, len(self.blobs[field]))
            length = integer(r['length'], 0, min(self.max_bytes, len(self.blobs[field]) - offset))
            total += length
            if total > self.max_bytes:
                raise Failure('capacity')
            seen.add(field)
            plan.append((field, offset, length))
        values = []
        for field, offset, length in plan:
            b = self.blobs[field]
            b.seek(offset)
            value = b.read(length)
            if len(value) != length:
                raise Failure('format')
            values.append(value)
        self.range_calls += 1
        self.blob_bytes += total
        self.max_range = max(self.max_range, total)
        return values

    def close(self):
        if self.report is not None:
            return self.report
        failed, closed = False, 0
        for blob in self.blobs.values():
            try:
                blob.close()
                closed += 1
            except Exception:
                failed = True
        self.blobs.clear()
        if self.con is not None:
            try:
                self.con.set_progress_handler(None, 0)
                self.con.set_authorizer(None)
                self.con.rollback()
                self.con.close()
            except Exception:
                failed = True
            self.con = None
        self.report = {'forced': failed, 'databaseClosed': not failed, 'blobHandlesClosed': closed, 'readOnly': True}
        return self.report


if __name__ == '__main__':
    serve_native(Session, ['ranges', 'stats'], ['ranges'])
