const TIPOS=['Teórica geral','Teórica específica'],ESPECIFICA=/\bPR[- ]?\d|procedimento|\bnorma|\bN[- ]?1[56]\d\d|ASME|AWS|\bAPI\b|Petrobras|crit[ée]rio de aceita/i;
const tipo=q=>TIPOS.includes(q.tipo)?q.tipo:TIPOS[ESPECIFICA.test(q.enunciado)?1:0];
const T=document.getElementById('t'),L='ABCDE',NIVEIS=['Básico','Intermediário','Avançado'];
let banco,prova,i,R,M,imediata,inicioProva;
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
return{materia:o.materia,enunciado:o.enunciado,alternativas:ops.map(p=>p[1]),correta:ops.findIndex(p=>p[0]==(o.correta||'').toUpperCase()),comentario:o.comentario||'',nivel:o.nivel,imagem:o.imagem||'',tipo:o.tipo}})}

async function importar(arquivos){try{const imagens=(await ler('imagens'))||{};let novas=null;
for(const f of arquivos){const nome=f.name.toLowerCase();
if(/\.(png|gif|jpe?g)$/.test(nome))imagens[f.name]=f;
else{const b=await f.arrayBuffer();let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){txt=new TextDecoder('windows-1252').decode(b)}
txt=txt.replace(/^\uFEFF/,'');const itens=nome.endsWith('.json')?JSON.parse(txt):lerCSV(txt);
novas=itens.filter(q=>q.enunciado&&q.alternativas&&q.alternativas.length>1&&q.correta>=0&&q.correta<q.alternativas.length)
.map(q=>({...q,materia:q.materia||'Sem matéria',nivel:NIVEIS.includes(q.nivel)?q.nivel:NIVEIS[1]}))}}
if(novas){if(!novas.length){alert('Nenhuma questão válida nesse arquivo.');return}
const junto=new Map(((await ler('banco'))||[]).map(q=>[chave(q),q]));novas.forEach(q=>{const v=junto.get(chave(q));junto.set(chave(q),{...q,tipo:q.tipo||(v&&v.tipo)})});await gravar('banco',[...junto.values()])}
await gravar('imagens',imagens);alert(novas?novas.length+' questões importadas!':'Figuras importadas!');inicio()}catch(e){alert('Não consegui importar esse arquivo.')}}

function atalho(tag,icone,titulo,desc,cls,fn){const e=el(tag,null,'atalho '+(cls||''),fn);const ic=document.createElement('i');ic.textContent=icone;const tx=document.createElement('span'),t=document.createElement('b'),d=document.createElement('small');t.textContent=titulo;d.textContent=desc;tx.append(t,d);e.append(ic,tx);return e}
async function inicio(){document.body.className='';banco=(await ler('banco'))||[];T.textContent='';scrollTo(0,0);
const topo=el('div',null,'hero');topo.innerHTML='<small>TREINAMENTO US N2</small><h1>Domine o ultrassom industrial</h1>';
atalho('button','▶','Iniciar simulado',banco.length?banco.length+' questões disponíveis':'Importe as questões primeiro','p',configurar);
atalho('button','＋','Cadastrar questão','Protegido por senha','',()=>protegido(()=>editar(-1)));
atalho('button','☰','Banco de questões','Protegido por senha','',()=>protegido(banco_tela));
atalho('button','📊','Desempenho','Seus resultados e pontos fracos','',desempenho);
const lb=atalho('label','⬆','Importar questões','Planilha, arquivo ou figuras','b'),inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.onchange=()=>importar([...inp.files]);lb.appendChild(inp);
atalho('button','✕','Fechar aplicativo','Sair do treinamento','sair',fechar)}
function fechar(){if(!confirm('Fechar o aplicativo?'))return;window.close();
setTimeout(()=>{T.textContent='';el('h2','Até a próxima!');el('div','Para fechar, use o botão ou gesto de início do celular.','c');el('button','Voltar ao app','p',inicio)},300)}
function configurar(){if(!banco.length){alert('Importe as questões primeiro.');return}T.textContent='';scrollTo(0,0);el('h2','Novo simulado');
const tp=sel('Tipo de prova',['Geral e específica',...TIPOS]),a=sel('Assunto',['Todos',...new Set(banco.map(q=>q.materia))]),nv=sel('Nível',['Todos',...NIVEIS]),qt=sel('Questões',[20,10,30,40,60]),m=sel('Correção',['Final','Imediata']);
el('button','INICIAR SIMULADO  →','p',()=>{const f=banco.filter(q=>(a.value=='Todos'||q.materia==a.value)&&(nv.value=='Todos'||q.nivel==nv.value)&&(tp.value=='Geral e específica'||tipo(q)==tp.value));
if(!f.length){alert('Não há questões com esse filtro.');return}
for(let k=f.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[f[k],f[j]]=[f[j],f[k]]}
prova=f.slice(0,+qt.value);R=prova.map(()=>-1);M=prova.map(()=>false);i=0;imediata=m.value=='Imediata';inicioProva=Date.now();mostrar()});
el('button','Voltar','link',inicio)}

async function figura(q){if(!q.imagem)return;const img=el('img'),f=((await ler('imagens'))||{})[q.imagem];
if(f)img.src=URL.createObjectURL(f);else img.alt='[Figura não importada: '+q.imagem+']'}
function no(pai,tag,cls,txt,fn){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(fn)e.onclick=fn;pai.appendChild(e);return e}
const relogio=()=>{const s=Math.floor((Date.now()-inicioProva)/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
setInterval(()=>{const r=document.getElementById('rel');if(r)r.textContent='⏱ '+relogio()},1000);
function mostrar(){T.textContent='';scrollTo(0,0);document.body.className='prova';const q=prova[i],fim=imediata&&R[i]>=0;
const topo=el('div',null,'lin');no(topo,'b','',q.materia);no(topo,'span','rel','⏱ '+relogio()).id='rel';
const cartao=el('div',null,'cartao');no(cartao,'small','','QUESTÃO '+(i+1)+' DE '+prova.length+' • '+tipo(q).toUpperCase());no(cartao,'div','',q.enunciado);figura(q);
q.alternativas.forEach((a,k)=>{const o=el('button',null,'op '+(fim&&k==q.correta?'v':fim&&k==R[i]?'x':k==R[i]?'m':''),()=>{if(!fim){R[i]=k;mostrar()}});no(o,'b','',L[k]);no(o,'span','',a)});
if(fim)el('div',(R[i]==q.correta?'✅ Você acertou!':'❌ A correta é a '+L[q.correta]+'.')+(q.comentario?'\n'+q.comentario:''),'c');
el('button',M[i]?'🚩 Marcada para revisar (tocar para tirar)':'🏳 Marcar para revisar','revisar'+(M[i]?' on':''),()=>{const y=scrollY;M[i]=!M[i];mostrar();scrollTo(0,y)});
const mapa=el('div',null,'mapa');prova.forEach((_,k)=>no(mapa,'button',(R[k]>=0?'feita ':'')+(M[k]?'marc ':'')+(k==i?'atual':''),k+1,()=>{i=k;mostrar()}));
const pe=el('div',null,'pe');no(pe,'button','','←',()=>{if(i>0){i--;mostrar()}}).disabled=!i;
if(i<prova.length-1)no(pe,'button','p','Próxima →',()=>{i++;mostrar()});else no(pe,'button','p','Finalizar ✓',finalizar);
if(i<prova.length-1)el('button','Finalizar prova','link',finalizar);
el('button','Sair da prova','link',()=>{if(confirm('Sair? As respostas serão perdidas.'))inicio()})}

async function desempenho(){const h=(await ler('historico'))||[];T.textContent='';scrollTo(0,0);el('h2','Meu desempenho');
if(!h.length)el('div','Finalize um simulado para ver seus números aqui.','c');else{
const notas=h.map(r=>Math.round(100*r.acertos/r.total)),c=h.reduce((s,r)=>s+r.acertos,0),n=h.reduce((s,r)=>s+r.total,0),g=Math.round(100*c/n);
const an=el('div',null,'anel');an.style.setProperty('--p',g+'%');no(an,'div','',g+'%');
cartoes([[h.length,'simulados'],[Math.max(...notas)+'%','melhor nota'],[n,'respondidas']]);
const soma={};h.forEach(r=>Object.entries(r.assuntos||{}).forEach(([m,v])=>{const x=soma[m]||(soma[m]=[0,0]);x[0]+=v[0];x[1]+=v[1]}));
const lista=Object.entries(soma).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]);
if(lista.length){el('div','Por assunto (do mais fraco ao mais forte)','rot');const cx=el('div',null,'c');
lista.forEach(([m,[a,t]])=>{const p=Math.round(100*a/t),l=no(cx,'div','lin');no(l,'span','',m);no(l,'b','',p+'%');const f=no(no(cx,'div','barra'),'i');f.style.width=p+'%';f.style.background=p<60?'#ff6b6b':p<80?'#f0b43c':'#34d399'})}
const pt={};h.forEach(r=>Object.entries(r.tipos||{}).forEach(([m,v])=>{const x=pt[m]||(pt[m]=[0,0]);x[0]+=v[0];x[1]+=v[1]}));
if(Object.keys(pt).length){el('div','Por tipo de prova','rot');cartoes(TIPOS.filter(t=>pt[t]).map(t=>[Math.round(100*pt[t][0]/pt[t][1])+'%',t]))}
el('div','Últimos simulados','rot');const cx=el('div',null,'c');h.slice(-8).reverse().forEach(r=>{const l=no(cx,'div','lin');no(l,'span','',new Date(r.data).toLocaleDateString('pt-BR'));no(l,'b','',r.acertos+'/'+r.total+' • '+Math.round(100*r.acertos/r.total)+'%')})}
el('button','Voltar ao início','p',inicio)}
function cartoes(itens){const st=el('div',null,'stats');for(const[v,t]of itens){const d=no(st,'div');no(d,'b','',v);d.append(t)}}

async function finalizar(){const b=R.filter(r=>r<0).length,v=M.filter(Boolean).length;if((b||v)&&!confirm(b+' em branco e '+v+' marcada(s) para revisar. Finalizar mesmo assim?'))return;document.body.className='';
const c=prova.filter((q,k)=>q.correta==R[k]).length,h=(await ler('historico'))||[];
const tipos={};prova.forEach((q,k)=>{const x=tipos[tipo(q)]||(tipos[tipo(q)]=[0,0]);x[0]+=q.correta==R[k];x[1]++});
const assuntos={};prova.forEach((q,k)=>{const x=assuntos[q.materia]||(assuntos[q.materia]=[0,0]);x[0]+=q.correta==R[k];x[1]++});
await gravar('historico',[...h,{data:new Date().toISOString(),acertos:c,total:prova.length,assuntos,tipos}]);
T.textContent='';scrollTo(0,0);el('h2','Nota: '+Math.round(100*c/prova.length)+'% ('+c+' de '+prova.length+')');el('button','Voltar ao início','p',inicio);
for(const[k,q]of prova.entries()){el('div',(k+1)+'. '+(R[k]==q.correta?'ACERTOU':'ERROU')+'\n'+q.enunciado+'\nCorreta: '+L[q.correta]+') '+q.alternativas[q.correta]+(q.comentario?'\n'+q.comentario:''),'c '+(R[k]==q.correta?'v':'x'));await figura(q)}}

if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
inicio();

const chave=q=>JSON.stringify([q.enunciado.trim(),q.alternativas,q.imagem||'']);
// a senha é criada no próprio celular; ela não fica no código publicado
async function protegido(abrir){let senha=await ler('senha');
if(!senha){const nova=prompt('Crie uma senha para cadastrar e editar questões:');if(!nova)return;if(prompt('Repita a senha:')!==nova){alert('As senhas não são iguais.');return}await gravar('senha',nova);return abrir()}
const x=prompt('Digite a senha:');if(x===senha)abrir();else if(x!==null)alert('Senha incorreta.')}
function campo(rotulo,tag,valor){el('div',rotulo,'rot');const e=el(tag);e.value=valor||'';return e}

async function editar(n){banco=(await ler('banco'))||[];const q=banco[n]||{materia:'',nivel:NIVEIS[1],enunciado:'',alternativas:[],correta:0,comentario:'',imagem:''};
T.textContent='';scrollTo(0,0);el('h2',n<0?'Cadastrar questão':'Editar questão');
const mat=campo('Assunto','input',q.materia),dl=el('datalist');dl.id='ass';mat.setAttribute('list','ass');
new Set(banco.map(x=>x.materia)).forEach(m=>{const o=document.createElement('option');o.value=m;dl.appendChild(o)});
const tp=sel('Tipo de prova',TIPOS);tp.value=tipo(q);
const nv=sel('Nível',NIVEIS);nv.value=q.nivel;
const en=campo('Enunciado','textarea',q.enunciado),alts=[...L].map((l,k)=>campo('Alternativa '+l,'input',q.alternativas[k]));
const cor=sel('Resposta correta',[...L]);cor.value=L[q.correta];
const com=campo('Comentário (opcional)','textarea',q.comentario);
el('div',q.imagem?'Figura atual: '+q.imagem:'Figura (opcional)','rot');const fig=el('input');fig.type='file';fig.accept='image/*';fig.className='arq';
el('button','SALVAR','p',async()=>{const ops=alts.map((a,k)=>[L[k],a.value.trim()]).filter(p=>p[1]),correta=ops.findIndex(p=>p[0]==cor.value);
if(!en.value.trim()||ops.length<2||correta<0){alert('Escreva o enunciado, ao menos 2 alternativas e escolha uma correta preenchida.');return}
let imagem=q.imagem||'';const f=fig.files[0];
if(f){const imagens=(await ler('imagens'))||{};imagem='cel_'+Date.now()+'_'+f.name;imagens[imagem]=f;await gravar('imagens',imagens)}
const nova={materia:mat.value.trim()||'Sem matéria',nivel:nv.value,enunciado:en.value.trim(),alternativas:ops.map(p=>p[1]),correta,comentario:com.value.trim(),imagem,tipo:tp.value};
if(n<0)banco.push(nova);else banco[n]=nova;await gravar('banco',banco);alert('Questão salva.');n<0?editar(-1):banco_tela()});
if(n>=0)el('button','Excluir questão','x',async()=>{if(!confirm('Excluir esta questão?'))return;banco.splice(n,1);await gravar('banco',banco);banco_tela()});
el('button','Voltar','link',n<0?inicio:banco_tela)}

async function banco_tela(){banco=(await ler('banco'))||[];T.textContent='';scrollTo(0,0);el('h2','Banco de questões');
const busca=campo('Buscar no enunciado','input',''),ass=sel('Assunto',['Todos',...new Set(banco.map(q=>q.materia))]),ft=sel('Tipo de prova',['Todos',...TIPOS]),cont=el('div',null,'rot'),lista=el('div');
function listar(){lista.textContent='';const t=busca.value.trim().toLowerCase();
const f=banco.map((q,k)=>[q,k]).filter(([q])=>(ass.value=='Todos'||q.materia==ass.value)&&(ft.value=='Todos'||tipo(q)==ft.value)&&q.enunciado.toLowerCase().includes(t));
cont.textContent=f.length+' de '+banco.length+' questões'+(f.length>50?' (mostrando 50)':'');
f.slice(0,50).forEach(([q,k])=>{const b=no(lista,'button','',null,()=>editar(k));no(b,'div','',q.enunciado.slice(0,110));no(b,'small','',q.materia+' • '+q.nivel+' • '+tipo(q))})}
busca.oninput=listar;ass.onchange=listar;ft.onchange=listar;listar();
el('button','Exportar questões','',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(banco)],{type:'application/json'}));a.download='questoes_celular.json';a.click()});
el('button','Voltar','p',inicio)}
