import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
const publicDir=new URL('../public/',import.meta.url),dist=new URL('../dist/',import.meta.url);
const files=['index.html','app.js','backend.js','vault.js','notion.js','session.js','sheet.js','cards.js','style.css','deck.html','deck.css','deck.js','catalog.json'];
await mkdir(dist,{recursive:true});
for(const file of files)await copyFile(new URL(file,publicDir),new URL(file,dist));
const csp="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://api.notion.com; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
for(const file of ['index.html','deck.html']){
 let html=await readFile(new URL(file,dist),'utf8');
 html=html.replace('name="app-runtime" content="local"','name="app-runtime" content="static"');
 html=html.replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer">`);
 await writeFile(new URL(file,dist),html);
}
await writeFile(new URL('.nojekyll',dist),'');
console.log('Versão estática pronta em dist/.');
