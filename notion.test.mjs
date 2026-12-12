import {test} from 'node:test';
import assert from 'node:assert/strict';
import {notionClient,sources} from './public/notion.js';
const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const page={id,url:'https://www.notion.so/'+id,last_edited_time:'v1',parent:{data_source_id:sources.characters},properties:{Nome:{type:'title',title:[{plain_text:'Modelo'}]}}};
test('cliente de navegador pagina o catálogo e usa autenticação apenas no cabeçalho',async()=>{
 const calls=[];const client=notionClient('test-token',{delay:0,fetcher:async(url,init)=>{
  calls.push({url,init});const second=JSON.parse(init.body).start_cursor;
  return Response.json({results:[page],has_more:calls.length===1,next_cursor:calls.length===1?'next':null});
 }});
 const result=await client.catalog();assert.equal(result.characters.length,2);assert.equal(calls.length,4);
 assert.equal(JSON.parse(calls[1].init.body).start_cursor,'next');assert.equal(calls[0].init.headers.Authorization,'Bearer test-token');
 assert(!JSON.stringify(result).includes('test-token'));assert(calls.every(c=>!c.url.includes('test-token')));
});
test('escrita direta protege escopo e conflito antes de enviar PATCH',async()=>{
 for(const changed of [{...page,last_edited_time:'v2'},{...page,parent:{data_source_id:sources.cards}}]){
  const methods=[];const client=notionClient('test-token',{delay:0,fetcher:async(url,init)=>{methods.push(init.method);return Response.json(changed);}});
  await assert.rejects(()=>client.save({kind:'characters',id,edited:'v1',changes:{Nome:'Novo'}}));assert.deepEqual(methods,['GET']);
 }
});
test('salva somente propriedades autorizadas e não repete criação incerta',async()=>{
 const calls=[];const client=notionClient('test-token',{delay:0,fetcher:async(url,init)=>{calls.push(init);return Response.json(page);}});
 await client.save({kind:'characters',id,edited:'v1',changes:{Nome:'Novo'}});
 assert.deepEqual(JSON.parse(calls[1].body),{properties:{Nome:{title:[{text:{content:'Novo'}}]}}});
 await assert.rejects(()=>client.save({kind:'characters',id,edited:'v1',changes:{Admin:'yes'}}));
 const failing=notionClient('test-token',{delay:0,fetcher:async()=>{throw Error('network');}});
 const body={requestId:'request',values:{Nome:'Carta'}};await assert.rejects(()=>failing.create(body));await assert.rejects(()=>failing.create(body),/Confira a biblioteca/);
});
