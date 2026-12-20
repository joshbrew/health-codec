"""Development-only independent Google protobuf reference. No network,protoc,device or crypto dependency."""
import sys,json,base64
import google.protobuf
from google.protobuf import descriptor_pb2,descriptor_pool,message_factory

request=json.load(sys.stdin)
file=descriptor_pb2.FileDescriptorProto(name='health_codec_esphome_reference.proto',package='reference',syntax='proto3')
for name,values in request['enums'].items():
    enum=file.enum_type.add(name=name)
    for key,value in values.items():enum.value.add(name=key,number=value)
types={'float':2,'int32':5,'uint64':4,'uint32':13,'bool':8,'string':9,'bytes':12,'fixed32':7,'sint32':17}
for name,schema in request['schemas'].items():
    message=file.message_type.add(name=name)
    for key,spec in schema['fields'].items():
        field=message.field.add(name=key,number=spec['id'],label=3 if spec['repeated'] else 1)
        typ=spec['type']
        if typ in types:field.type=types[typ]
        else:
            field.type=14 if typ in request['enums'] else 11
            field.type_name='.reference.'+typ
pool=descriptor_pool.DescriptorPool();pool.Add(file)
out=[]
for sample in request['samples']:
    cls=message_factory.GetMessageClass(pool.FindMessageTypeByName('reference.'+sample['name']))
    instance=cls();instance.ParseFromString(base64.b64decode(sample['wire']))
    out.append({'name':sample['name'],'wire':base64.b64encode(instance.SerializeToString(deterministic=True)).decode('ascii')})
json.dump({'implementation':'google.protobuf','version':google.protobuf.__version__,'samples':out},sys.stdout,separators=(',',':'))
