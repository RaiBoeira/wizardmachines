import {test} from 'node:test';
import assert from 'node:assert/strict';
import {numeric,stepped} from './public/sheet.js';
test('contadores preservam ausência de valor e rejeitam valores inválidos',()=>{assert.equal(numeric(''),null);assert.equal(numeric(null),null);assert.equal(numeric('-1'),null);assert.equal(numeric('1.5'),null);assert.equal(numeric('3'),3);});
test('contadores não ficam negativos e faíscas respeitam o limite',()=>{assert.equal(stepped(0,-1),0);assert.equal(stepped('',1),1);assert.equal(stepped(10,1,10),10);assert.equal(stepped(3,-1),2);});
