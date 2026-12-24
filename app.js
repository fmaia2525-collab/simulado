const T=document.getElementById('t'),L='ABCDE',NIVEIS=['Básico','Intermediário','Avançado'];
let banco,prova,i,R,imediata;
function el(tag,txt,cls,fn){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;if(fn)e.onclick=fn;T.appendChild(e);return e}
function sel(rotulo,ops){el('div',rotulo,'rot');const s=el('select');ops.forEach(o=>{const e=document.createElement('option');e.textContent=o;s.appendChild(e)});return s}
const db=new Promise((ok,no)=>{const r=indexedDB.open('usn2',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=no});
async function ler(k){const d=await db;return new Promise((ok,no)=>{const r=d.transaction('d').objectStore('d').get(k);r.onsuccess=()=>ok(r.result);r.onerror=no})}
async function gravar(k,v){const d=await db;return new Promise((ok,no)=>{const t=d.transaction('d','readwrite');t.objectStore('d').put(v,k);t.oncomplete=ok;t.onerror=no})}

function lerCSV(txt){const sep=txt.split('\n')[0].includes(';')?';':',';const linhas=[];let l=[],c='',q=false;
for(let k=0;k<txt.length;k++){const x=txt[k];
if(q){if(x=='"'){if(txt[k+1]=='"'){c+='"';k++}else q=false}else c+=x}
else if(x=='"'&&!c)q=true;else if(x==sep){l.push(c);c=''}else if(x=='\n'){l.push(c.replace(/\r$/,''));linhas.push(l);l=[];c=''}else c+=x}
if(c||l.length){l.push(c);linhas.push(l)}
const cab=linhas.shift().map(s=>s.trim().toLowerCase());
return linhas.map(v=>{const o={};cab.forEach((n,k)=>o[n]=(v[k]||'').trim());
const ops=[...L].map(a=>[a,o[a.toLowerCase()]]).filter(p=>p[1]);
return{materia:o.materia,enunciado:o.enunciado,alternativas:ops.map(p=>p[1]),correta:ops.findIndex(p=>p[0]==(o.correta||'').toUpperCase()),comentario:o.comentario||'',nivel:o.nivel,imagem:o.imagem||''}})}

async function importar(arquivos){try{const imagens=(await ler('imagens'))||{};let novas=null;
for(const f of arquivos){const nome=f.name.toLowerCase();
if(/\.(png|gif|jpe?g)$/.test(nome))imagens[f.name]=f;
else{const b=await f.arrayBuffer();let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){txt=new TextDecoder('windows-1252').decode(b)}
txt=txt.replace(/^\uFEFF/,'');const itens=nome.endsWith('.json')?JSON.parse(txt):lerCSV(txt);
novas=itens.filter(q=>q.enunciado&&q.alternativas&&q.alternativas.length>1&&q.correta>=0&&q.correta<q.alternativas.length)
.map(q=>({...q,materia:q.materia||'Sem matéria',nivel:NIVEIS.includes(q.nivel)?q.nivel:NIVEIS[1]}))}}
if(novas){if(!novas.length){alert('Nenhuma questão válida nesse arquivo.');return}
if(banco.length&&!confirm('Substituir as '+banco.length+' questões do celular por '+novas.length+'?'))return;await gravar('banco',novas)}
await gravar('imagens',imagens);alert(novas?novas.length+' questões importadas!':'Figuras importadas!');inicio()}catch(e){alert('Não consegui importar esse arquivo.')}}

async function inicio(){banco=(await ler('banco'))||[];const h=(await ler('historico'))||[];T.textContent='';scrollTo(0,0);
const c=h.reduce((s,r)=>s+r.acertos,0),n=h.reduce((s,r)=>s+r.total,0);
const topo=el('div',null,'hero');topo.innerHTML='<small>TREINAMENTO US N2</small><h1>Domine o ultrassom industrial</h1>';
const st=el('div',null,'stats');for(const[v,t]of[[banco.length,'questões'],[n?Math.round(100*c/n)+'%':'—','aproveitamento'],[h.length,'simulados']]){const d=document.createElement('div'),x=document.createElement('b');x.textContent=v;d.append(x,t);st.appendChild(d)}
if(!banco.length)el('div','Para começar, toque no botão abaixo e escolha o arquivo minhas_341_questoes.csv na pasta Downloads.','c');
else{el('h2','Novo simulado');
const a=sel('Assunto',['Todos',...new Set(banco.map(q=>q.materia))]),nv=sel('Nível',['Todos',...NIVEIS]),qt=sel('Questões',[20,10,30,40,60]),m=sel('Correção',['Final','Imediata']);
el('button','INICIAR SIMULADO  →','p',()=>{const f=banco.filter(q=>(a.value=='Todos'||q.materia==a.value)&&(nv.value=='Todos'||q.nivel==nv.value));
if(!f.length){alert('Não há questões com esse filtro.');return}
for(let k=f.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[f[k],f[j]]=[f[j],f[k]]}
prova=f.slice(0,+qt.value);R=prova.map(()=>-1);i=0;imediata=m.value=='Imediata';mostrar()})}
const lb=el('label','⬆  Importar questões ou figuras',banco.length?'b':'b p'),inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.onchange=()=>importar([...inp.files]);lb.appendChild(inp)}

async function figura(q){if(!q.imagem)return;const img=el('img'),f=((await ler('imagens'))||{})[q.imagem];
if(f)img.src=URL.createObjectURL(f);else img.alt='[Figura não importada: '+q.imagem+']'}
function mostrar(){T.textContent='';scrollTo(0,0);const q=prova[i],fim=imediata&&R[i]>=0;
el('div','Questão '+(i+1)+' de '+prova.length+' • '+q.materia);el('div',q.enunciado,'c');figura(q);
const area=el('div');q.alternativas.forEach((a,k)=>area.appendChild(el('button',L[k]+') '+a,fim&&k==q.correta?'v':fim&&k==R[i]?'x':k==R[i]?'m':'',()=>{if(!fim){R[i]=k;mostrar()}})));
if(fim&&q.comentario)el('div',q.comentario,'c');
if(i<prova.length-1)el('button','Próxima →','p',()=>{i++;mostrar()});
if(i>0)el('button','← Anterior','',()=>{i--;mostrar()});
el('button','Finalizar','',finalizar);
el('button','Sair da prova','',()=>{if(confirm('Sair? As respostas serão perdidas.'))inicio()})}
async function finalizar(){const b=R.filter(r=>r<0).length;if(b&&!confirm(b+' em branco. Finalizar?'))return;
const c=prova.filter((q,k)=>q.correta==R[k]).length,h=(await ler('historico'))||[];
await gravar('historico',[...h,{data:new Date().toISOString(),acertos:c,total:prova.length}]);
T.textContent='';scrollTo(0,0);el('h2','Nota: '+Math.round(100*c/prova.length)+'% ('+c+' de '+prova.length+')');el('button','Voltar ao início','p',inicio);
for(const[k,q]of prova.entries()){el('div',(k+1)+'. '+(R[k]==q.correta?'ACERTOU':'ERROU')+'\n'+q.enunciado+'\nCorreta: '+L[q.correta]+') '+q.alternativas[q.correta]+(q.comentario?'\n'+q.comentario:''),'c '+(R[k]==q.correta?'v':'x'));await figura(q)}}

if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
inicio();
