"""Original synthetic databases for read-only range/snapshot proofs;no vendor recordings."""
import sqlite3
import sys
from pathlib import Path
sys.path.insert(0,sys.argv[1])
from health_wire import decode
config=decode(Path(sys.argv[2]).read_bytes())
path=config['path']
con=sqlite3.connect(path)
if config.get('update'):
    con.execute('UPDATE PrimaryData SET LiveIBI=?,Title=? WHERE TestRecID=?',(config['update'], 'changed by writer', config['testRecId']))
    con.commit();con.close();sys.exit(0)
if config.get('encoding'):
    con.execute("PRAGMA encoding='"+config['encoding']+"'")
con.execute('CREATE TABLE VersionTable(Version INTEGER)')
con.execute('INSERT INTO VersionTable VALUES(?)',(config.get('version',9),))
if config.get('duplicateVersion'):con.execute('INSERT INTO VersionTable VALUES(9)')
types={'integer':'INTEGER','real':'FLOAT','text':'TEXT','blob':'BLOB'}
columns=[f+' '+types[k]+(' PRIMARY KEY AUTOINCREMENT'if f=='TestRecID'else' NOT NULL'if f=='ClientRecID'else'')for f,k in config['schema']]
if config.get('extraColumn'):columns.append('Unexpected BLOB')
con.execute('CREATE TABLE PrimaryData('+','.join(columns)+')')
con.execute('CREATE TABLE Client(ClientRecID INTEGER,Password TEXT)')
con.execute('INSERT INTO Client VALUES(7,?)',('synthetic-account-trap',))
row=config['input']['row']
row.update(config.get('row', {}))
con.execute('INSERT INTO PrimaryData('+','.join(row)+') VALUES('+','.join('?'for _ in row)+')',tuple(row.values()))
if config.get('bigBlob'):
    con.execute('UPDATE PrimaryData SET LiveIBI=zeroblob(?)',(config['bigBlob'],))
if config.get('view'):
    con.execute('ALTER TABLE PrimaryData RENAME TO Original')
    con.execute('CREATE VIEW PrimaryData AS SELECT * FROM Original')
con.commit()
if config.get('wal'):con.execute('PRAGMA journal_mode=WAL')
con.close()
