import {createTokenStore} from './token-store.mjs';
import {cardProperties,validRequestId} from './card-api.mjs';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export const sources={characters:'efe47573-fc74-4bb6-abb0-ab3f7254ac46',cards:'9a9af2e5-4161-48b2-85fd-020f5540298e',lines:'93688344-4f27-4eec-ba39-1e7f5ca2c8a4'};
const fields={characters:['Nome','Lado'],cards:['Nome','Efeito','Notas','Alcance','Ativação / teste','Categoria','Disponibilidade','Tipo de habilidade'],lines:['Valor / descrição','Item ou habilidade']};
const sameId=(a,b)=>a?.replaceAll('-','')===b?.replaceAll('-','');
export function normalize(p){return {id:p.id,url:p.url,edited:p.last_edited_time,values:Object.fromEntries(Object.entries(p.properties).map(([k,v])=>[k,['title','rich_text'].includes(v.type)?v[v.type].map(t=>t.plain_text??t.text?.content??'').join(''):v.type==='relation'?v.relation.map(r=>r.id):v.type==='select'?v.select?.name??'':v.type==='number'?v.number:null]))};}
export function encode(value,property){if(['title','rich_text'].includes(property.type)){if(typeof value!=='string'||value.length>20000)throw Error('Texto inválido.');return {[property.type]:Array.from({length:Math.ceil(value.length/2000)},(_,i)=>({text:{content:value.slice(i*2000,(i+1)*2000)}}))};}if(property.type==='select'){if(typeof value!=='string')throw Error('Opção inválida.');return {select:value?{name:value}:null};}if(property.type==='relation'){if(!Array.isArray(value)||value.length>30||value.some(v=>! /^[0-9a-f-]{32,36}$/i.test(v)))throw Error('Relação inválida.');return {relation:value.map(id=>({id}))};}throw Error('Campo não editável.');}
export function createServer({fetcher=fetch,initialToken=process.env.NOTION_TOKEN??'',persistToken=async()=>{}}={}){
 let token=initialToken,queue=Promise.resolve(),last=0;
 const notion=(path,method='GET',body)=>{const run=queue.then(async()=>{await new Promise(r=>setTimeout(r,Math.max(0,350-(Date.now()-last))));last=Date.now();const r=await fetcher('https://api.notion.com/v1/'+path,{method,headers:{Authorization:'Bearer '+token,'Notion-Version':'2025-09-03','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});const data=await r.json();if(!r.ok){const e=Error(r.status===401?'Chave do Notion inválida.':r.status===404?'Compartilhe as três bases com a integração do Notion.':r.status===429?'Limite do Notion atingido. Aguarde e atualize.':'O Notion não concluiu a operação. Verifique permissões e tente atualizar.');e.status=r.status;throw e;}return data;});queue=run.catch(()=>{});return run;};
 const all=async(id)=>{let rows=[],cursor;do{const r=await notion(`data_sources/${id}/query`,'POST',{page_size:100,...(cursor?{start_cursor:cursor}:{})});rows.push(...r.results.map(normalize));cursor=r.has_more?r.next_cursor:null;if(r.has_more&&!cursor)throw Error('Paginação incompleta do Notion.');if(rows.length>5000)throw Error('Catálogo excede o limite de leitura.');}while(cursor);return rows;};
 let saving=false;const creations=new Map();
 return http.createServer(async(req,res)=>{const origin=`http://${req.headers.host}`;const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj));};try{
 if(!/^127\.0\.0\.1:\d+$/.test(req.headers.host??''))return send(403,{error:'Host inválido.'});
 if(req.headers.origin&&req.headers.origin!==origin)return send(403,{error:'Origem inválida.'});
 if(req.method!=='GET'&&req.headers.origin!==origin)return send(403,{error:'Origem obrigatória.'});
 const path=new URL(req.url,origin).pathname;
 const body=async()=>{let data='';for await(const chunk of req){data+=chunk;if(data.length>100000)throw Error('Pedido muito grande.');}return JSON.parse(data);};
 if(path==='/api/status'&&req.method==='GET')return send(200,{connected:!!token});
 if(path==='/api/connect'&&req.method==='POST'){const b=await body();if(typeof b.token!=='string'||b.token.length<20||b.token.length>500)throw Error('Chave inválida.');if(saving)return send(409,{error:'Aguarde o salvamento.'});await queue;await persistToken(b.token);token=b.token;return send(200,{connected:true});}
 if(path.startsWith('/api/')&&!token)return send(401,{error:'Conecte uma integração do Notion para carregar as fichas.'});
 if(path==='/api/catalog'&&req.method==='GET'){const data={};for(const [key,id]of Object.entries(sources))data[key]=await all(id);return send(200,{...data,syncedAt:new Date().toISOString()});}
 if(path==='/api/create-card'&&req.method==='POST'){
 const b=await body();if(!validRequestId(b.requestId))throw Error('Identificador de criação inválido.');
 const properties=cardProperties(b.values,encode);const fingerprint=JSON.stringify(properties);const previous=creations.get(b.requestId);
 if(previous){if(previous.fingerprint!==fingerprint)return send(409,{error:'Pedido de criação já usado para outra carta.'});if(previous.page)return send(200,{page:previous.page});return send(409,{error:'A criação anterior pode ter sido concluída. Atualize a biblioteca e confira antes de criar novamente.'});}
 if(saving)return send(409,{error:'Aguarde o salvamento em andamento.'});if(creations.size>=1000)throw Error('Limite de criações desta sessão atingido. Reinicie o aplicativo.');
 saving=true;creations.set(b.requestId,{fingerprint});try{const page=normalize(await notion('pages','POST',{parent:{type:'data_source_id',data_source_id:sources.cards},properties}));creations.set(b.requestId,{fingerprint,page});return send(200,{page});}finally{saving=false;}
 }
 if(path==='/api/save'&&req.method==='POST'){
 if(saving)return send(409,{error:'Outro salvamento está em andamento.'});saving=true;
 try{const b=await body();if(!Object.hasOwn(sources,b.kind)||! /^[0-9a-f-]{32,36}$/i.test(b.id)||typeof b.edited!=='string'||!b.changes||Array.isArray(b.changes))throw Error('Alteração inválida.');
 const p=await notion('pages/'+b.id);if(!sameId(p.parent?.data_source_id,sources[b.kind]))return send(403,{error:'Registro fora das bases do jogo.'});if(p.last_edited_time!==b.edited)return send(409,{error:'Esta ficha mudou no Notion. Seu rascunho foi mantido. Atualize a ficha antes de reaplicar a alteração.'});
 const properties={};for(const [key,value]of Object.entries(b.changes)){if(!fields[b.kind].includes(key)||!p.properties[key])throw Error('Campo não permitido.');if(key==='Item ou habilidade'){for(const id of value){const related=await notion('pages/'+id);if(!sameId(related.parent?.data_source_id,sources.cards))throw Error('Item fora da biblioteca.');}}properties[key]=encode(value,p.properties[key]);}if(!Object.keys(properties).length)throw Error('Nenhuma alteração.');
 const result=await notion('pages/'+b.id,'PATCH',{properties});return send(200,{page:normalize(result)});
 }finally{saving=false;}}
 if(req.method!=='GET')return send(405,{error:'Método inválido.'});
 const files={'/':'index.html','/app.js':'app.js','/session.js':'session.js','/backend.js':'backend.js','/notion.js':'notion.js','/vault.js':'vault.js','/sheet.js':'sheet.js','/cards.js':'cards.js','/style.css':'style.css','/deck':'deck.html','/deck.html':'deck.html','/deck.css':'deck.css','/deck.js':'deck.js'};if(!files[path])return send(404,{error:'Não encontrado.'});const file=files[path];const content=await readFile(new URL('public/'+file,import.meta.url));res.writeHead(200,{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html','Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'self'",'X-Content-Type-Options':'nosniff'});res.end(content);
 }catch(e){send(e.status===401?401:400,{error:e.message});}});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const vault=createTokenStore();let token=process.env.NOTION_TOKEN??'';if(!token){try{token=await vault.load();}catch{console.error('Não foi possível carregar a chave salva. Reconecte o Notion no aplicativo.');}}createServer({initialToken:token,persistToken:value=>vault.save(value)}).listen(4317,'127.0.0.1',()=>console.log('Wizards: http://127.0.0.1:4317'));}
