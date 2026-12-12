export const sources={characters:'efe47573-fc74-4bb6-abb0-ab3f7254ac46',cards:'9a9af2e5-4161-48b2-85fd-020f5540298e',lines:'93688344-4f27-4eec-ba39-1e7f5ca2c8a4'};
const allowed={characters:['Nome','Lado'],cards:['Nome','Efeito','Notas','Alcance','Ativação / teste','Categoria','Disponibilidade','Tipo de habilidade'],lines:['Valor / descrição','Item ou habilidade']};
const same=(a,b)=>a?.replaceAll('-','')===b?.replaceAll('-','');
export function normalize(p){return {id:p.id,url:p.url,edited:p.last_edited_time,values:Object.fromEntries(Object.entries(p.properties).map(([k,v])=>[k,['title','rich_text'].includes(v.type)?v[v.type].map(t=>t.plain_text??t.text?.content??'').join(''):v.type==='relation'?v.relation.map(r=>r.id):v.type==='select'?v.select?.name??'':v.type==='number'?v.number:null]))};}
export function encode(value,type){
 if(['title','rich_text'].includes(type)){if(typeof value!=='string'||value.length>20000)throw Error('Texto inválido.');return {[type]:Array.from({length:Math.ceil(value.length/2000)},(_,i)=>({text:{content:value.slice(i*2000,(i+1)*2000)}}))};}
 if(type==='select'){if(typeof value!=='string')throw Error('Opção inválida.');return {select:value?{name:value}:null};}
 if(type==='relation'){if(!Array.isArray(value)||value.length>30||value.some(id=>!/^[\da-f-]{32,36}$/i.test(id)))throw Error('Relação inválida.');return {relation:value.map(id=>({id}))};}
 throw Error('Campo não editável.');
}
export function notionClient(token,{fetcher=fetch,delay=350}={}){
 let queue=Promise.resolve(),last=0;
 const request=(path,method='GET',body)=>{
  const job=queue.then(async()=>{await new Promise(r=>setTimeout(r,Math.max(0,delay-(Date.now()-last))));last=Date.now();
   const response=await fetcher('https://api.notion.com/v1/'+path,{method,headers:{Authorization:'Bearer '+token,'Notion-Version':'2025-09-03','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});
   const result=await response.json();if(!response.ok){const error=Error(response.status===401?'Chave inválida ou revogada. Reconecte o administrador.':response.status===403?'A integração não tem permissão para esta operação.':response.status===404?'Compartilhe as bases do jogo com esta integração.':response.status===429?'Limite do Notion atingido. Aguarde antes de tentar novamente.':'O Notion não concluiu a operação.');error.status=response.status;throw error;}return result;
  });queue=job.catch(()=>{});return job;
 };
 async function catalog(){const data={};for(const [kind,id]of Object.entries(sources)){let cursor;data[kind]=[];do{const page=await request(`data_sources/${id}/query`,'POST',{page_size:100,...(cursor?{start_cursor:cursor}:{})});data[kind].push(...page.results.map(normalize));cursor=page.has_more?page.next_cursor:null;if(page.has_more&&!cursor)throw Error('Leitura incompleta.');if(data[kind].length>5000)throw Error('Catálogo muito grande.');}while(cursor);}return {...data,syncedAt:new Date().toISOString()};}
 async function save(body){
  if(!Object.hasOwn(sources,body.kind)||!/^[\da-f-]{32,36}$/i.test(body.id)||!body.changes)throw Error('Alteração inválida.');
  const page=await request('pages/'+body.id);
  if(!same(page.parent?.data_source_id,sources[body.kind]))throw Error('Registro fora das bases do jogo.');
  if(page.last_edited_time!==body.edited)throw Error('O modelo mudou no Notion. Atualize antes de reaplicar sua alteração.');
  const properties={};for(const [key,value]of Object.entries(body.changes)){
   if(!allowed[body.kind].includes(key)||!page.properties[key])throw Error('Campo não permitido.');
   properties[key]=encode(value,page.properties[key].type);
   if(key==='Item ou habilidade')for(const id of value){const related=await request('pages/'+id);if(!same(related.parent?.data_source_id,sources.cards))throw Error('Carta fora da biblioteca.');}
  }
  if(!Object.keys(properties).length)throw Error('Nenhuma alteração.');
  return {page:normalize(await request('pages/'+body.id,'PATCH',{properties}))};
 }
 const creations=new Map();
 async function create(body){
  if(!body.requestId||creations.has(body.requestId))throw Error('Confira a biblioteca antes de repetir esta criação.');
  if(typeof body.values?.Nome!=='string'||!body.values.Nome.trim()||body.values.Nome.length>200)throw Error('Dê um nome à carta (até 200 caracteres).');
  const properties={};for(const [key,value]of Object.entries(body.values)){if(!allowed.cards.includes(key))throw Error('Campo não permitido.');properties[key]=encode(value,key==='Nome'?'title':['Categoria','Disponibilidade','Tipo de habilidade'].includes(key)?'select':'rich_text');}
  creations.set(body.requestId,true);
  return {page:normalize(await request('pages','POST',{parent:{type:'data_source_id',data_source_id:sources.cards},properties}))};
 }
 return {catalog,save,create,validate:()=>request('data_sources/'+sources.characters)};
}
