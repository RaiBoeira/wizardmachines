import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newSelection,loadSession,saveSession,sessionKey} from './public/session.js';
const row={id:'ab-cd',values:{Nome:'Teste',Lado:'Jogador'}};
const catalog={cards:[{id:'card',values:{Nome:'Espada'}}],lines:[{id:'line',values:{Personagem:['abcd'],Campo:'PV','Valor / descrição':'12'}},{id:'other',values:{Personagem:['other']}}]};
test('a partida preserva uma cópia independente do catálogo',()=>{
 const selection=newSelection(row,catalog);
 selection.row.values.Nome='Pessoal';selection.lines[0].values['Valor / descrição']='3';selection.cards[0].values.Nome='Minha espada';
 assert.equal(row.values.Nome,'Teste');assert.equal(catalog.lines[0].values['Valor / descrição'],'12');assert.equal(catalog.cards[0].values.Nome,'Espada');
 assert.equal(selection.lines.length,1);assert.equal(selection.resources.PV,12);
});
test('personagem e inimigo sobrevivem ao recarregamento sem compartilhar recursos',()=>{
 const storage=new Map();storage.getItem=k=>storage.get(k)??null;storage.setItem=(k,v)=>storage.set(k,v);
 const session=loadSession(storage);session.character=newSelection(row,catalog);session.enemy=newSelection(row,catalog);
 session.character.resources.PV=4;session.character.lines[0].values['Valor / descrição']='9';saveSession(storage,session);
 const restored=loadSession(storage);assert.equal(restored.character.resources.PV,4);assert.equal(restored.enemy.resources.PV,12);assert.equal(restored.character.lines[0].values['Valor / descrição'],'9');
 storage.setItem(sessionKey,'broken');assert.throws(()=>loadSession(storage));assert.equal(storage.getItem(sessionKey),'broken');
});
