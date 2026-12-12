import {writeFile} from 'node:fs/promises';
import {notionClient} from '../public/notion.js';
let catalog;
if(process.env.NOTION_TOKEN){catalog=await notionClient(process.env.NOTION_TOKEN).catalog();}
else if(process.argv.includes('--local')){
 const response=await fetch('http://127.0.0.1:4317/api/catalog');
 if(!response.ok)throw Error('Inicie e conecte o aplicativo local antes de exportar.');
 catalog=await response.json();
}else throw Error('Configure o secret NOTION_TOKEN para atualizar o catálogo.');
// Export only the game's approved schema, never integration metadata or credentials.
const fields={characters:['Nome','Lado','PV','Escudos','Instinto','Precisão','Oculto','Brutal'],cards:['Nome','Categoria','Disponibilidade','Tipo de habilidade','Ativação / teste','Alcance','Efeito','Notas'],lines:['Personagem','Campo','Ordem','Valor / descrição','Item ou habilidade']};
const result={syncedAt:catalog.syncedAt};
for(const [kind,keys]of Object.entries(fields))result[kind]=catalog[kind].map(row=>({id:row.id,url:row.url,edited:row.edited,values:Object.fromEntries(Object.entries(row.values).filter(([key])=>keys.includes(key)))}));
await writeFile(new URL('../public/catalog.json',import.meta.url),JSON.stringify(result));
console.log(`Catálogo exportado: ${result.characters.length} personagens e ${result.cards.length} cartas.`);
