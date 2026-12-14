import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newSelection,loadSession,saveSession,sessionKey,allowedEquipment} from './public/session.js';
const row={id:'ab-cd',values:{Nome:'Teste',Lado:'Jogador'}};
const catalog={cards:[{id:'card',values:{Nome:'Espada'}}],lines:[{id:'line',values:{Personagem:['abcd'],Campo:'PV','Valor / descrição':'12'}},{id:'other',values:{Personagem:['other']}}]};
test('a partida preserva uma cópia independente do catálogo',()=>{
 const selection=newSelection(row,catalog);
 selection.row.values.Nome='Pessoal';selection.lines[0].values['Valor / descrição']='3';selection.cards[0].values.Nome='Minha espada';
 assert.equal(row.values.Nome,'Teste');assert.equal(catalog.lines[0].values['Valor / descrição'],'12');assert.equal(catalog.cards[0].values.Nome,'Espada');
 assert.equal(selection.lines.length,1);assert.equal(selection.resources.PV,12);
});

test('migra o terceiro slot sem perder recursos ou a carta anterior',()=>{
 const slots=[1,2,3].map(n=>({id:'slot'+n,values:{Campo:'Slot '+n,'Item ou habilidade':n===3?['card']:[]}}));
 const consumable={id:'consumable',values:{Campo:'Consumível'}};
 const original={version:1,character:{...newSelection(row,catalog),lines:[...slots,consumable],resources:{PV:4}},enemy:null};
 let serialized=JSON.stringify(original);const storage={getItem:()=>serialized,setItem:(key,value)=>serialized=value};
 const migrated=loadSession(storage);
 assert.deepEqual(migrated.character.lines.map(l=>l.id),['slot1','slot2','consumable']);
 assert.equal(migrated.character.resources.PV,4);
 assert.deepEqual(migrated.character.retiredEquipment[0].values['Item ou habilidade'],['card']);
 assert.equal(loadSession(storage).character.retiredEquipment.length,1);
 assert.equal(allowedEquipment(slots,{values:{Lado:'Inimigo'}}).length,3);
});
test('personagem e inimigo sobrevivem ao recarregamento sem compartilhar recursos',()=>{
 const storage=new Map();storage.getItem=k=>storage.get(k)??null;storage.setItem=(k,v)=>storage.set(k,v);
 const session=loadSession(storage);session.character=newSelection(row,catalog);session.enemy=newSelection(row,catalog);
 session.character.resources.PV=4;session.character.lines[0].values['Valor / descrição']='9';saveSession(storage,session);
 const restored=loadSession(storage);assert.equal(restored.character.resources.PV,4);assert.equal(restored.enemy.resources.PV,12);assert.equal(restored.character.lines[0].values['Valor / descrição'],'9');
 storage.setItem(sessionKey,'broken');assert.throws(()=>loadSession(storage));assert.equal(storage.getItem(sessionKey),'broken');
});
