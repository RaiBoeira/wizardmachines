export const cardOptions={Categoria:['Arma de precisão','Arma corpo a corpo','Magia Ofensiva','Magia Passiva','Equipamento de Defesa','Habilidade','Uso Único','Equipamento especial'],Disponibilidade:['Compartilhado','Jogador','Inimigo'],'Tipo de habilidade':['Ativa','Passiva','Especial']};
export function cardProperties(input,encode){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Carta inválida.');
 if(typeof input.Nome!=='string'||!input.Nome.trim()||input.Nome.length>200)throw Error('Dê um nome à carta (até 200 caracteres).');
 const result={};for(const [key,value]of Object.entries(input)){if(!['Nome','Categoria','Disponibilidade','Tipo de habilidade','Efeito','Alcance','Ativação / teste','Notas'].includes(key))throw Error('Campo não permitido na carta.');if(cardOptions[key]){if(value&&!cardOptions[key].includes(value))throw Error('Categoria ou tipo inválido.');result[key]=encode(value,{type:'select'});}else result[key]=encode(value,{type:key==='Nome'?'title':'rich_text'});}return result;
}
export function validRequestId(value){return typeof value==='string'&&/^[0-9a-f-]{36}$/i.test(value);}
