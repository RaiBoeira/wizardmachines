import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createTokenStore} from './token-store.mjs';
test('protege a chave com DPAPI e a recupera em uma nova instância',{skip:process.platform!=='win32'},async t=>{const directory=await mkdtemp(join(tmpdir(),'wizards-vault-test-'));t.after(()=>rm(directory,{recursive:true,force:true}));const store=createTokenStore({directory});assert.equal(await store.load(),'');const token='dummy-test-token-not-a-real-secret';await store.save(token);assert.equal((await readFile(join(directory,'notion-token.dpapi'),'utf8')).includes(token),false);assert.equal(await createTokenStore({directory}).load(),token);await store.save(token+'-replaced');assert.equal(await createTokenStore({directory}).load(),token+'-replaced');});
