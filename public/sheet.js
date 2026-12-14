import {allowedEquipment} from './session.js';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
export const attributes=['Instinto','Precisão','Oculto','Brutal'];
const paths={
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 2v4 M12 18v4 M2 12h4 M18 12h4',
 magic:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
 fist:'M6 12V6a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-6a2 2 0 0 1 4 0v6-3a2 2 0 0 1 4 0v6l-4 7H9l-6-7a2 2 0 0 1 3-2l3 3',
 heart:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',
 shield:'m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z',
 bolt:'m14 2-10 12h7l-1 8 10-12h-7Z',
 smoke:'M3 16h18 M5 21h14 M7 12c-6-5 6-5 0-10 M15 12c-6-5 6-5 0-10',
 sword:'m15 3 6-1-1 6-12 12-4-4Z M3 13l8 8 M2 22l4-4',
 flame:'M13 2c1 7 8 8 7 14a8 8 0 0 1-16 0c0-4 3-7 5-9 0 4 2 5 3 5 2-2 2-5 1-10Z',
 potion:'M9 2h6 M10 2v6L4 18q-1 4 3 4h10q4 0 3-4L14 8V2 M7 15h10',
 gear:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 2h6l1 4 4 1 2 5-3 3 0 5-5 2-3-3-5 0-2-5 3-3 0-5Z',
 wizard:'m12 2 7 15H5Z M2 21h20 M10 12h4',
 skull:'M5 16a9 9 0 1 1 14 0v6H5Z M8 11h1 M15 11h1 M9 18v4 M15 18v4'
};
const keys={'Instinto':'eye','Precisão':'target','Oculto':'magic','Brutal':'fist','PV':'heart','Escudos':'shield','Faíscas':'bolt','Fumaça':'smoke','Arma de precisão':'target','Arma corpo a corpo':'sword','Magia Ofensiva':'flame','Magia Passiva':'magic','Equipamento de Defesa':'shield','Habilidade':'bolt','Uso Único':'potion','Equipamento especial':'gear','Jogador':'wizard','Inimigo':'skull'};
export function icon(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');for(const [k,v]of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',class:'game-icon'}))svg.setAttribute(k,v);const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[keys[name]??'magic']);svg.append(p);return svg;}
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const equalId=(a,b)=>a?.replaceAll('-','')===b?.replaceAll('-','');
export function numeric(value){return String(value??'').trim()!==''&&Number.isSafeInteger(Number(value))&&Number(value)>=0?Number(value):null;}
export function stepped(value,delta,max=999){return Math.min(max,Math.max(0,(numeric(value)??0)+delta));}
function section(parent,title,note,cls=''){const s=node('section',undefined,'sheet-section '+cls);s.append(node('h3',title));if(note)s.append(node('p',note,'muted'));parent.append(s);return s;}
function counter(parent,name,value,{max=999,onChange,description}={}){const box=node('div',undefined,'counter');const title=node('div',undefined,'counter-title');title.append(icon(name),node('span',name));const input=node('input');input.type='number';input.min='0';input.max=String(max);input.step='1';input.value=value??'';input.placeholder='—';input.setAttribute('aria-label',name);const minus=node('button','−'),plus=node('button','+');minus.type=plus.type='button';minus.setAttribute('aria-label','Diminuir '+name);plus.setAttribute('aria-label','Aumentar '+name);const update=()=>{minus.disabled=input.disabled||numeric(input.value)===0;plus.disabled=input.disabled||(numeric(input.value)??0)>=max;};const change=()=>{input.setCustomValidity('');if(input.value!==''&&(!input.validity.valid||numeric(input.value)===null)){input.setCustomValidity('Use um número inteiro entre 0 e '+max+'.');input.reportValidity();return;}input.setCustomValidity('');update();onChange?.(input.value);input.dispatchEvent(new Event('sheet-change',{bubbles:true}));};minus.onclick=()=>{if(input.disabled)return;input.value=stepped(input.value,-1,max);change();};plus.onclick=()=>{if(input.disabled)return;input.value=stepped(input.value,1,max);change();};input.oninput=change;input.onchange=change;const stepper=node('div',undefined,'stepper');stepper.append(minus,input,plus);box.append(title,stepper);if(description)box.append(node('small',description));parent.append(box);update();return input;}
export function buildCharacterSheet({area,row,data,controls,field,options,clean,cards,mode='admin',session,onSave}){
 const lines=data.lines.filter(l=>l.values.Personagem?.some(p=>equalId(p,row.id))).sort((a,b)=>(a.values.Ordem??999)-(b.values.Ordem??999));
 const find=name=>lines.find(l=>normalize(l.values.Campo)===normalize(name));
 const identity=section(area,'Identidade');identity.classList.add('identity-fields');field(identity,'Nome',row.values.Nome,row,'characters','Nome');field(identity,'Lado',row.values.Lado,row,'characters','Lado',{options:options.Lado.map(x=>[x,x])});
 addPortrait(identity,row,{session,onSave,readonly:mode==='read'});
 const attr=section(area,'Atributos',mode==='local'?'Alterações da partida salvas automaticamente neste navegador.':'Valores do modelo oficial do personagem.');const attrGrid=node('div',undefined,'counter-grid');attr.append(attrGrid);
 function baseCounter(parent,name){const line=find(name),value=line?.values['Valor / descrição'];if(line&&(numeric(value)!==null||!value)){const input=counter(parent,name,value);controls.push({input,page:line,kind:'lines',key:'Valor / descrição',original:JSON.stringify(value??''),multiple:false});}else if(line){field(parent,name,value,line,'lines','Valor / descrição');}else{const missing=node('div',undefined,'counter');const title=node('div',name,'counter-title');title.prepend(icon(name));missing.append(title,node('p','Sem linha cadastrada no Notion.','muted'));parent.append(missing);}}
 attributes.forEach(name=>baseCounter(attrGrid,name));
 if(mode==='local'){
 const resources=section(area,'Recursos da partida','Ganhe, perca ou gaste durante o jogo. Estes contadores ficam salvos neste navegador; não alteram a ficha-base no Notion.','resource-section');
 let state=session.resources;
 const initial=name=>name==='Faíscas'?1:name==='Fumaça'?0:numeric(find(name)?.values['Valor / descrição']??row.values[name]);
 const hint=node('p','','muted resource-feedback');hint.setAttribute('role','status');
 const save=()=>{try{session.resources=state;onSave();hint.textContent='Recursos da partida salvos neste navegador.';}catch{hint.textContent='Não foi possível guardar os recursos. Mantenha esta ficha aberta.';}};
 const resourceGrid=node('div',undefined,'counter-grid');resources.append(resourceGrid);const inputs={};for(const name of ['PV','Escudos','Faíscas','Fumaça']){const max=name==='Faíscas'?10:999;const value=Object.hasOwn(state,name)?numeric(state[name]):initial(name);inputs[name]=counter(resourceGrid,name,value===null?null:Math.min(value,max),{max,description:name==='Faíscas'?'Máximo de 10':name==='PV'?'Vida atual':name==='Escudos'?'Proteção disponível':'Tokens acumulados',onChange:v=>{state[name]=numeric(v);save();}});}
 const reset=node('button','Reiniciar recursos da partida','reset-resources');reset.onclick=()=>{if(!confirm('Reiniciar PV e escudos pelos valores-base, faíscas em 1 e fumaça em 0?'))return;state={};for(const [name,input]of Object.entries(inputs)){input.value=initial(name)??'';input.dispatchEvent(new Event('change'));}save();};resources.append(hint,reset);
 }
 const base=section(area,'Valores iniciais',mode==='local'?'Valores usados ao reiniciar os recursos desta cópia.':'PV e escudos de início de partida do modelo.');const baseGrid=node('div',undefined,'counter-grid');base.append(baseGrid);['PV','Escudos'].forEach(name=>baseCounter(baseGrid,name));
 const equipment=allowedEquipment(lines.filter(l=>/slot|consum[ií]vel/i.test(l.values.Campo)),row);const abilities=lines.filter(l=>/habilidade/i.test(l.values.Campo));
 const equipmentArea=section(area,'Cartas de equipamento',mode==='local'?'Escolha cartas para sua partida. As trocas ficam salvas neste navegador.':mode==='admin'?'Trocas e retiradas são aplicadas ao salvar no Notion.':'Equipamentos do modelo oficial.');cards.slots(equipmentArea,equipment,controls);
 if(!equipment.length)equipmentArea.append(node('p','Este personagem ainda não tem slots cadastrados na ficha do Notion.','muted'));
 const abilityArea=section(area,'Cartas de habilidade','Ativas, passivas e especiais fazem parte da mesma biblioteca.');cards.slots(abilityArea,abilities,controls);
 if(!abilities.length)abilityArea.append(node('p','Este personagem ainda não tem espaços de habilidade cadastrados no Notion.','muted'));
 const other=lines.filter(l=>l.values.Campo&&![...attributes,'PV','Escudos'].some(n=>normalize(n)===normalize(l.values.Campo))&&!/slot|consum[ií]vel|habilidade/i.test(l.values.Campo));
 if(other.length){const rest=section(area,'Conceito e detalhes');for(const line of other)field(rest,line.values.Campo,line.values['Valor / descrição'],line,'lines','Valor / descrição');}

}
function idKey(value){return value.replaceAll('-','');}

function addPortrait(parent,row,{session,onSave,readonly=false}={}){
 const frame=node('div',undefined,'character-portrait'),stage=node('div',undefined,'portrait-stage'),image=node('img');image.alt='Ilustração de '+row.values.Nome;image.hidden=true;const placeholder=node('div',undefined,'portrait-placeholder');placeholder.append(icon('Jogador'),node('strong','Ilustração do personagem'),node('span','Reserve este espaço para seu feiticeiro e mecha.'));stage.append(image,placeholder);
 const label=node('label','Adicionar ilustração','portrait-upload'),input=node('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';label.append(input);const note=node('p','Imagem local neste navegador. PNG, JPG ou WebP, até 2 MB.','muted');note.setAttribute('role','status');const key='wizards:portrait:v1:'+idKey(row.id);
 const show=value=>{image.src=value;image.hidden=false;placeholder.hidden=true;};try{const saved=session?session.portrait:localStorage.getItem(key);if(saved&&/^data:image\/(png|jpeg|webp);base64,/.test(saved))show(saved);}catch{}
 input.onchange=()=>{const file=input.files[0];if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024){note.textContent='Escolha PNG, JPG ou WebP de até 2 MB.';input.value='';return;}const reader=new FileReader();reader.onload=()=>{const value=String(reader.result);try{if(session){session.portrait=value;onSave();}else localStorage.setItem(key,value);show(value);note.textContent='Ilustração salva neste navegador.';}catch{note.textContent='Não há espaço para guardar esta imagem. Escolha uma menor.';}};reader.onerror=()=>note.textContent='Não foi possível ler a imagem.';reader.readAsDataURL(file);};frame.append(stage);if(!readonly)frame.append(label,note);parent.prepend(frame);
}
