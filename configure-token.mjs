import {createTokenStore} from './token-store.mjs';
if(process.stdin.isTTY)process.stdin.setRawMode(true);
process.stdin.setEncoding('utf8');let input='';
console.log('Pronto para receber a chave por entrada oculta.');
process.stdin.on('data',async chunk=>{if(chunk.includes('\u0003'))process.exit(1);input+=chunk;if(!/[\r\n]/.test(input))return;process.stdin.pause();try{const token=input.trim();await createTokenStore().save(token);const recovered=await createTokenStore().load();if(recovered!==token)throw Error('Falha de verificação.');console.log('Chave protegida salva e leitura validada.');process.exit(0);}catch{console.error('Não foi possível salvar a chave protegida.');process.exit(1);}});
