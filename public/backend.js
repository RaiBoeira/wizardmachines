import {notionClient} from './notion.js';
import {rememberToken,recalledToken,forgetToken} from './vault.js';
export const staticMode=document.querySelector('meta[name="app-runtime"]')?.content==='static';
const cacheKey='wizardmachines:catalog:v1:'+new URL('.',import.meta.url).pathname;
let client=null;
export function cachedCatalog(){try{const value=JSON.parse(localStorage.getItem(cacheKey));return validCatalog(value)?value:null;}catch{return null;}}
function validCatalog(value){return value&&['characters','cards','lines'].every(key=>Array.isArray(value[key]));}
export function cacheCatalog(value){if(!validCatalog(value))throw Error('Catálogo inválido.');try{localStorage.setItem(cacheKey,JSON.stringify(value));return true;}catch{return false;}}
export async function api(path,body){
 if(!staticMode){const r=await fetch('api/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const value=await r.json();if(!r.ok)throw Error(value.error??'Não foi possível conectar.');return value;}
 if(path==='status'){const token=await recalledToken();if(token)client=notionClient(token);return {connected:!!client};}
 if(path==='connect'){
  const candidate=notionClient(body.token);await candidate.validate();
  if(body.remember)await rememberToken(body.token);else await forgetToken();
  client=candidate;return {connected:true};
 }
 if(path==='disconnect'){await forgetToken();client=null;return {connected:false};}
 if(path==='catalog'){
  if(client)return client.catalog();
  const response=await fetch('catalog.json?t='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('Não foi possível atualizar o catálogo publicado.');const value=await response.json();if(!validCatalog(value))throw Error('Catálogo publicado inválido.');return value;
 }
 if(!client)throw Error('Conecte sua chave para editar o Notion.');
 if(path==='save')return client.save(body);
 if(path==='create-card')return client.create(body);
 throw Error('Operação desconhecida.');
}
