import {readFile} from 'node:fs/promises';
import {mkdtemp,writeFile,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
export async function makeUnisensFixture(){const ref=JSON.parse(await readFile(new URL('../../../health-codec/tests/fixtures/unisens-reference.json',import.meta.url),'utf8')),path=await mkdtemp(join(tmpdir(),'health-codec-unisens-'));
 await writeFile(join(path,'unisens.xml'),ref.header);for(const [id,bytes]of Object.entries(ref.files))await writeFile(join(path,id),Uint8Array.from(bytes));return{path,ref,async close(){for(const id of ['unisens.xml',...Object.keys(ref.files)])await unlink(join(path,id)).catch(()=>{});await rmdir(path);}};
}
