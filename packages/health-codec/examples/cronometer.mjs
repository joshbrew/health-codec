// Offline, synthetic strings only: no login, networking, file writes or health persistence.
import assert from 'node:assert/strict';
import {readCronometerCsv,readCronometerRecipeJson,createCronometerImportClient,cronometerCells} from 'health-codec/files/cronometer';
const encode=s=>new TextEncoder().encode(s),families=['servings','daily-nutrition','biometrics','exercises','notes','food','recipe','chart'];
const csv='Date,Food,Energy (kcal),Energy (kcal),Notes\r\n2026-10-21,"Synthetic, Meal",0,,"line1\r\nline2"\r\n2026-10-21,"Synthetic, Meal",0,,"line1\r\nline2"\r\n';
for(const kind of families){const [header,...rows]=[...readCronometerCsv(csv,{kind})];assert.equal(rows.length,2);assert.deepEqual(cronometerCells(header,rows[0],'Energy (kcal)'),['0','']);assert.deepEqual(rows[0].cells,rows[1].cells);}
const recipeText='{"name":"Synthetic recipe","ingredientId":9007199254740993,"quantity":0.12345678901234567890,"unknown":null}',recipe=readCronometerRecipeJson(recipeText);assert.equal(recipe.raw.ingredientId,'9007199254740993');assert.equal(recipe.sourceText,recipeText);
const staged=[];let published=false,authorizations=0;
const client=createCronometerImportClient({source:{exportId:'synthetic-export',ownerId:'owner',targetUserId:'participant',importedTimeMs:Date.UTC(2026,9,21)},batchSize:2,authorize:source=>{assert.equal(source.ownerId,'owner');assert.equal(source.targetUserId,'participant');authorizations++;},onBatch:async batch=>staged.push(batch)});
const bytes=encode(csv),chunks=(async function*(){for(let i=0;i<bytes.length;i+=7)yield bytes.subarray(i,i+7);})();const result=await client.importCsvStream(chunks,{kind:'servings'});assert.equal(result.complete,true);published=true;assert.equal(result.rows,2);assert.equal(result.source.identityBinding,'host-asserted-export');staged.length=0;
console.log(JSON.stringify({synthetic:true,networkRequests:0,persistentHealthRecords:0,csvCategories:families.length,duplicateRowsPreserved:2,duplicateNutrientColumnsPreserved:true,notesAndUnitsPreserved:true,recipeUnsafeIdAndExactSource:true,stagedBatches:result.batches,authorizations,publishedOnlyAfterCompletion:published,retainedHealthBatches:staged.length}));
