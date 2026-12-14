import {api,staticMode,cachedCatalog,cacheCatalog} from './backend.js';
import {createCardTools,makeCard} from './cards.js';
import {icon,buildCharacterSheet} from './sheet.js';
import {newSelection,loadSession,saveSession} from './session.js';
const $=s=>document.querySelector(s),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let data=cachedCatalog()??{characters:[],cards:[],lines:[]},tab='mine',busy=false,editing=null,controls=[];
const id=v=>v?.replaceAll('-','');const belongs=(line,c)=>line.values.Personagem?.some(v=>id(v)===id(c.id));
const clean=v=>String(v??'').replace(/<br\s*\/?\s*>/gi,'\n');
let admin=false,session={version:1,character:null,enemy:null},storageBroken=false,personalControls=[];
try{session=loadSession(localStorage);}catch(e){storageBroken=true;$('#notice').textContent=e.message+' Os dados anteriores foram preservados.';}
const isEnemy=row=>row.values.Lado==='Inimigo';
const localKey=()=>tab==='enemy'?'enemy':'character';
function persist(){
 if(storageBroken)throw Error('O armazenamento anterior não pôde ser lido. Faça um backup antes de substituir os dados.');
 saveSession(localStorage,session);
}
function selectCharacter(row,key){
 if(session[key]&&!confirm('Você tem certeza? Isso vai substituir '+(key==='enemy'?'o inimigo do jogo':'o seu personagem atual')+' e todas as alterações desta partida.'))return;
 const previous=session[key];session[key]=newSelection(row,data);
 try{persist();}catch(e){session[key]=previous;$('#notice').textContent='Não foi possível guardar a escolha: '+e.message;return;}
 switchTab(key==='enemy'?'enemy':'mine');
}
function categories(){
 const previous=$('#category').value;$('#category').replaceChildren(new Option('Todas as categorias',''));
 const rows=tab==='cards'?data.cards:data.characters,key=tab==='cards'?'Categoria':'Lado';
 [...new Set(rows.map(p=>p.values[key]).filter(Boolean))].sort().forEach(v=>$('#category').add(new Option(v,v)));$('#category').value=previous;
}
function personalSheet(key){
 const host=$('#personal'),selection=session[key];host.replaceChildren();
 if(!selection){host.append(el('h2',key==='enemy'?'Escolha o inimigo do jogo':'Escolha seu personagem'),el('p',key==='enemy'?'O grupo deverá escolher o mesmo inimigo. A seleção e os valores ficam salvos apenas neste navegador.':'Escolha um personagem abaixo para começar. Sua ficha e seu progresso serão salvos neste navegador.','muted'));return;}
 const head=el('div',undefined,'personal-head'),change=el('button',key==='enemy'?'Escolher outro inimigo':'Escolher outro personagem');change.onclick=()=>switchTab(key==='enemy'?'enemies':'characters');
 head.append(el('h2',key==='enemy'?'Inimigo do Jogo':'Meu Personagem'),change);host.append(head,el('p','Cópia da partida • salva neste navegador • atualizar o catálogo não substitui esta ficha','muted'));
 if(key==='enemy')host.append(el('p','Cada jogador mantém seus próprios valores. Não há sincronização entre os navegadores.','muted'));
 if(selection.retiredEquipment?.length)host.append(el('p','Regra atual: dois slots de equipamento. O terceiro slot foi desativado; seu conteúdo anterior foi preservado no armazenamento local.','muted'));
 const status=el('p','','local-save-status');status.setAttribute('role','status');host.append(status);
 const area=el('div',undefined,'personal-sheet');host.append(area);personalControls=[];
 const saved=()=>{persist();status.textContent='Partida salva neste navegador.';};
 const localField=(...args)=>{const before=controls;controls=personalControls;try{field(...args);}finally{controls=before;}};
 const localData={characters:[selection.row],lines:selection.lines,cards:selection.cards};
 buildCharacterSheet({area,row:selection.row,data:localData,controls:personalControls,field:localField,options,clean,mode:'local',session:selection,onSave:saved,cards:createCardTools({data:localData,api,icon,options,allowEdit:false,local:true})});
 const autosave=()=>{for(const c of personalControls){if(c.input.validity&&!c.input.validity.valid)continue;c.page.values[c.key]=current(c);}try{saved();}catch(e){status.textContent='Não foi possível salvar: '+e.message;}};
 area.addEventListener('input',autosave);area.addEventListener('change',autosave);area.addEventListener('sheet-change',autosave);
}
function render(){
 const grid=$('#grid');grid.replaceChildren();
 const personal=tab==='mine'||tab==='enemy',deck=tab==='deck';
 $('#personal').hidden=!personal;$('#deck-panel').hidden=!deck;grid.hidden=deck;document.querySelector('.filters').hidden=deck||personal;
 $('#create-card').hidden=true;$('#count').textContent='';
 if(deck){const frame=$('#deck-frame');if(!frame.getAttribute('src'))frame.src=frame.dataset.src;return;}
 if(personal){personalSheet(localKey());if(session[localKey()]){grid.hidden=true;return;}}
 const enemy=tab==='enemies'||tab==='enemy',key=tab==='cards'?'Categoria':'Lado';
 const term=personal?'':$('#search').value.toLocaleLowerCase('pt-BR'),category=personal?'':$('#category').value;
 const rows=(tab==='cards'?data.cards:data.characters.filter(row=>isEnemy(row)===enemy)).filter(p=>(!category||p.values[key]===category)&&Object.values(p.values).join(' ').toLocaleLowerCase('pt-BR').includes(term));
 $('#count').textContent=`${rows.length} ${tab==='cards'?'cartas':enemy?'inimigos':'personagens'}`;
 if(!rows.length){const empty=el('div',undefined,'empty');empty.append(el('h2',enemy?'Inimigos em preparação':'Nenhum registro nesta seleção.'),el('p',enemy?'Os inimigos serão adicionados ao catálogo. Este espaço está reservado para escolher o adversário da sessão.':'Atualize o catálogo ou altere a busca.'));grid.append(empty);return;}
 for(const row of rows){
  if(tab==='cards'){grid.append(makeCard(row,icon));continue;}
  const card=el('article',undefined,'card'),categoryLabel=el('div',row.values.Lado||'Personagem','type');categoryLabel.prepend(icon(row.values.Lado));card.append(categoryLabel,el('h2',row.values.Nome||'Sem nome'));
  const stats=el('div',undefined,'stats');for(const name of ['Instinto','Precisão','Oculto','Brutal']){const line=data.lines.find(l=>belongs(l,row)&&l.values.Campo===name),v=line?line.values['Valor / descrição']:row.values[name],stat=el('div',undefined,'stat'),label=el('span',name);label.prepend(icon(name));stat.append(label,el('b',v===''||v==null?'—':v));stats.append(stat);}card.append(stats);
  const concept=data.lines.find(l=>belongs(l,row)&&l.values.Campo==='Conceito');if(concept?.values['Valor / descrição'])card.append(el('p',clean(concept.values['Valor / descrição'])));
  const actions=el('div',undefined,'catalog-actions');
  if(!personal){const open=el('button',admin?'Editar modelo':'Abrir ficha');open.onclick=()=>openEditor(row);actions.append(open);}
  const choose=el('button',enemy?'Escolher este inimigo':'Escolher este personagem','primary');choose.onclick=()=>selectCharacter(row,enemy?'enemy':'character');actions.append(choose);card.append(actions);grid.append(card);
 }
}
function switchTab(next){tab=next;document.querySelectorAll('[data-tab]').forEach(n=>n.classList.toggle('active',n.dataset.tab===tab));$('#category').value='';$('#search').value='';categories();render();}
async function refresh(){if(busy||editing||document.querySelector('.card-dialog[open]'))return;busy=true;$('#refresh').disabled=true;$('#status').textContent=staticMode&&!connected?'Atualizando catálogo publicado…':'Consultando o Notion…';try{data=await api('catalog');const cached=cacheCatalog(data);categories();if(!['mine','enemy','deck'].includes(tab))render();else if((tab==='mine'||tab==='enemy')&&!session[localKey()])render();$('#status').textContent=(staticMode&&!connected?'Catálogo publicado: ':'Notion consultado: ')+new Date(data.syncedAt).toLocaleString('pt-BR');if(!storageBroken)$('#notice').textContent=cached?'':'O catálogo foi carregado, mas não há espaço para guardá-lo neste navegador.';}catch(e){$('#status').textContent='Sem sincronização';$('#notice').textContent=e.message+(data.characters.length?' Os dados exibidos são da última leitura.':'');}finally{busy=false;$('#refresh').disabled=false;}}
function field(parent,label,value,page,kind,key,{options,multiple=false}={}){const wrap=el('label',label);let input;if(options){input=el('select');input.multiple=multiple;if(!multiple)input.add(new Option('Não definido',''));for(const [v,t]of options)input.add(new Option(t,v));if(multiple){for(const o of input.options)o.selected=(value??[]).includes(o.value);}else input.value=value??'';}else{input=el(key==='Nome'?'input':'textarea');input.value=value??'';}wrap.append(input);parent.append(wrap);controls.push({input,page,kind,key,original:JSON.stringify(value??(multiple?[]:'')),multiple});}
const options={Categoria:['Arma de precisão','Arma corpo a corpo','Magia Ofensiva','Magia Passiva','Equipamento de Defesa','Habilidade','Uso Único','Equipamento especial'],Disponibilidade:['Compartilhado','Jogador','Inimigo'],'Tipo de habilidade':['Ativa','Passiva','Especial'],Lado:['Jogador','Inimigo']};
function openEditor(row){
 editing={row,kind:'characters',readonly:!admin};controls=[];
 $('#edit-title').replaceChildren(icon(row.values.Lado),document.createTextNode(row.values.Nome||'Sem nome'));
 $('#edit-meta').textContent=admin?'Modo administrador: alterações neste modelo serão enviadas ao Notion.':'Modelo oficial · somente leitura. Escolha este personagem para modificar sua cópia da partida.';
 $('#notion-link').href=row.url;$('#notion-link').hidden=!admin;$('#save').hidden=!admin;$('#save-status').textContent='';
 const area=$('#edit-fields');area.replaceChildren();
 buildCharacterSheet({area,row,data,controls,field,options,clean,mode:admin?'admin':'read',cards:createCardTools({data,api,icon,options,onChange:render,allowEdit:admin,readonly:!admin})});
 if(!admin)area.querySelectorAll('input,select,textarea,button').forEach(n=>n.disabled=true);
 $('#editor').showModal();
}
const current=c=>c.multiple?[...c.input.selectedOptions].map(o=>o.value):c.input.value;
const dirty=()=>!!editing&&!editing.readonly&&controls.some(c=>JSON.stringify(current(c))!==c.original);
function closeEditor(){if($('#save').disabled)return;if(dirty()&&!confirm('Descartar alterações não salvas?'))return;editing=null;controls=[];$('#editor').close();refresh();}
$('#close-editor').onclick=closeEditor;$('#editor').addEventListener('cancel',e=>{e.preventDefault();closeEditor();});
$('#save').onclick=async()=>{if(!admin||!editing||editing.readonly)return;for(const c of controls){if(!c.input.reportValidity())return;}const groups=new Map();for(const c of controls){const value=current(c);if(JSON.stringify(value)===c.original)continue;if(!groups.has(c.page.id))groups.set(c.page.id,{id:c.page.id,kind:c.kind,edited:c.page.edited,changes:{}});groups.get(c.page.id).changes[c.key]=value;}if(!groups.size){$('#save-status').textContent='Nenhuma alteração para salvar.';return;}$('#save').disabled=true;controls.forEach(c=>c.input.disabled=true);$('#close-editor').disabled=true;$('#editor').oncancel=e=>e.preventDefault();let saved=0;try{for(const g of groups.values()){const result=await api('save',g);const list=data[g.kind],index=list.findIndex(p=>p.id===g.id);if(index>=0)list[index]=result.page;for(const c of controls.filter(c=>c.page.id===g.id)){c.page=result.page;c.original=JSON.stringify(current(c));}saved++;}$('#save-status').textContent='Salvo no Notion. As fichas usarão os novos valores.';render();}catch(e){$('#save-status').textContent=(saved?`${saved} registro(s) salvo(s). `:'')+e.message+' Se houve falha de conexão, confira no Notion antes de tentar novamente.';}finally{$('#save').disabled=false;controls.forEach(c=>c.input.disabled=false);$('#close-editor').disabled=false;$('#editor').oncancel=null;}};
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>switchTab(b.dataset.tab);
let connected=false;
function setAdmin(value){admin=value;$('#admin-mode').checked=value;try{localStorage.setItem('wizardmachines:admin-mode',String(value));}catch{}render();}
$('#admin-mode').onchange=e=>{if(e.target.checked&&!connected){e.target.checked=false;connect();return;}setAdmin(e.target.checked);};
$('#search').oninput=render;$('#category').onchange=render;$('#refresh').onclick=refresh;
const connect=()=>$('#connection').showModal();$('#configure').onclick=connect;$('#start').onclick=connect;document.querySelector('[data-close]').onclick=()=>$('#connection').close();
$('#connect-form').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;try{const token=$('#token').value;$('#token').value='';await api('connect',{token,remember:$('#remember-admin').checked});connected=true;setAdmin(true);$('#configure').textContent='Administrador conectado';$('#token').placeholder='Chave salva — só preencha para trocar';$('#connection').close();await refresh();}catch(err){$('#connect-error').textContent=err.message;}finally{button.disabled=false;}};
setInterval(()=>{if(!document.hidden&&!$('#connection').open)refresh();},30000);
window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue='';}});
if(staticMode){
 $('#connection-note').textContent='O acesso fica apenas neste navegador. Lembre-o somente em um dispositivo seu. Limpar os dados do site remove o acesso e a partida. A chave nunca faz parte do site publicado.';
 $('#remember-label').hidden=false;$('#forget-admin').hidden=false;$('#configure').textContent='Acesso de administrador';
 document.querySelector('.edition').textContent='WIZARDMACHINES';
}
$('#forget-admin').onclick=async()=>{try{await api('disconnect');connected=false;setAdmin(false);$('#token').value='';$('#token').placeholder='';$('#configure').textContent='Acesso de administrador';$('#connection').close();await refresh();}catch(e){$('#connect-error').textContent=e.message;}};
async function initialize(){
 try{const status=await api('status');connected=status.connected;if(connected){$('#configure').textContent='Administrador conectado';$('#token').placeholder='Acesso salvo — preencha apenas para trocar';let remembered=false;try{remembered=localStorage.getItem('wizardmachines:admin-mode')==='true';}catch{}setAdmin(remembered);}}
 catch(e){$('#connect-error').textContent=e.message;}
 await refresh();
}

const createButton=el('button','Criar carta','primary');createButton.hidden=true;createButton.id='create-card';document.querySelector('.filters').append(createButton);createButton.onclick=()=>createCardTools({data,api,icon,options,onChange:()=>{categories();render();}}).edit();

render();

initialize();
