"""Independent synthetic vectors: Python's non-reflected crc_hqx plus bit reversal.
No vendor runtime,source table,patient recording or manufacturer example is executed/copied.
"""
import binascii,hashlib,json,struct
def reverse(value,bits):
    return int(f'{value:0{bits}b}'[::-1],2)
def crc(payload):
    return reverse(binascii.crc_hqx(bytes(reverse(v,8) for v in payload),0),16)
out=bytearray(); digest=hashlib.sha256()
for n in range(65536):
    payload=struct.pack('<H',n); word=struct.pack('<H',crc(payload));out.extend(word);digest.update(payload+word)
vectors=[]
for n in range(256):
    payload=f'MSH|^~\\&|SYNTHETIC\rOBX|1|ST|TEST||{n}\r'.encode('ascii')
    checksum=crc(payload);wire=b'\x0b'+payload+f'{checksum:04X}'.encode('ascii')+b'\x1c\x0d'
    vectors.append({'payload':payload.hex(),'wire':wire.hex(),'checksum':checksum})
print(json.dumps({'crcWords':out.hex(),'vectors':vectors,'twoByteInputs':65536,'wireVectors':256,'crcSha256':digest.hexdigest(),'vendorRuntimeExecuted':False,'physicalHardware':False}))
