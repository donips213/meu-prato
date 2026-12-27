// Relógio (Health Connect), lembretes e botão voltar
const N=window.NATIVO,LER=['steps','sleep','weight','bodyFat','workouts','basalCalories'],hcOn=()=>localStorage.getItem('hc')=='1';
const meia=d=>{const x=pd(d);return x.toISOString()},ld=s=>iso(new Date(s));
async function relogio(pedir){if(!N||hcRun)return;if(UP){if(pedir)say('O relógio fica ligado ao primeiro usuário deste celular, para não misturar os dados.');return}hcRun=1;let n=0,erros=0;try{
 const a=await N.Health.isAvailable();if(!a.available){if(pedir){say('Instale ou atualize o Health Connect e tente de novo.');N.Health.openHealthConnectSettings().catch(()=>{})}return}
 const au=pedir?await N.Health.requestAuthorization({read:LER}):await N.Health.checkAuthorization({read:LER}),ok=t=>(au.readAuthorized||[]).includes(t);
 if(!LER.some(ok)){if(pedir)say('Nenhuma permissão liberada. Você pode mudar isso no Health Connect.');return}
 localStorage.setItem('hc','1');const ds=[6,5,4,3,2,1,0].map(i=>shift(iso(),-i)),new_={},w={},tr=async f=>{try{await f()}catch{erros++}},ini=meia(ds[0]),fim=new Date().toISOString();ds.forEach(d=>new_[d]={});
 if(ok('steps'))for(const d of ds)await tr(async()=>{const e=d==iso()?fim:meia(shift(d,1)),r=await N.Health.queryAggregated({dataType:'steps',startDate:meia(d),endDate:e,bucket:'day',aggregation:'sum'});new_[d].passos=Math.round((r.samples||[]).reduce((t,x)=>t+(+x.value||0),0))});
 if(ok('sleep'))await tr(async()=>{const r=await N.Health.readSamples({dataType:'sleep',startDate:new Date(+pd(ds[0])-12*36e5).toISOString(),endDate:fim,limit:200}),t={};for(const s of r.samples||[]){const d=ld(s.endDate),o=s.sourceId||s.sourceName||'x',ac=(s.stages||[]).filter(g=>g.stage=='awake').reduce((z,g)=>z+g.durationMinutes,0);if(!new_[d])continue;t[d]??={};t[d][o]=(t[d][o]||0)+Math.max(0,s.value-ac)}for(const d in t)new_[d].sono=Math.round(Math.min(20,Math.max(...Object.values(t[d]))/60)*10)/10});
 if(ok('workouts'))await tr(async()=>{const r=await N.Health.queryWorkouts({startDate:ini,endDate:fim,limit:100});for(const x of r.workouts||[]){const d=ld(x.startDate);if(new_[d])new_[d].treino=(new_[d].treino||0)+x.duration/60}});
 for(const[t,k,a,b]of[['weight','kg',35,350],['bodyFat','gord',3,70],['basalCalories','tmb',700,4000]])if(ok(t))await tr(async()=>{const r=await N.Health.readSamples({dataType:t,startDate:new Date(Date.now()-29*864e5).toISOString(),endDate:fim,limit:60,ascending:true});for(const x of r.samples||[])if(okn(x.value,a,b))(w[ld(x.startDate)]??={})[k]=Math.round(x.value*10)/10});
 for(const d of ds){const o=day(d),v=new_[d],m={...o};if(v.passos>0){const h=Math.min(1e5,v.passos);if(o.pr==null){m.passos=Math.max(h,o.passos||0);m.aj=m.passos-h}else if(h>=o.pr)m.passos=Math.max(0,h+(o.aj||0));if(o.pr==null||h>=o.pr)m.pr=h}if(v.treino&&Math.round(v.treino)>(o.treino||0))m.treino=Math.min(900,Math.round(v.treino));if(v.sono)m.sono=v.sono;if(JSON.stringify(m)!=JSON.stringify(o)&&(m.passos||m.sono||m.treino)){save('dia-'+d,m);n++}}
 for(const d in w){const k='peso-'+d,o=S[k];if(o&&!o.hc){const e={};for(const c of['gord','tmb'])if(w[d][c]&&!o[c])e[c]=w[d][c];if(Object.keys(e).length){save(k,{...o,...e});n++}continue}if(!w[d].kg){if(!w[d].gord)continue;w[d].kg=o?.kg||plan().kg}const m={...o,...w[d],hc:1};if(JSON.stringify(m)!=JSON.stringify(o)){save(k,m);n++}}
 if(pedir)say(erros?'Parte dos dados do relógio não pôde ser lida. Tente de novo mais tarde.':n?'Dados do relógio atualizados.':'Tudo em dia com o relógio.')
 }catch{if(pedir)say('Não consegui falar com o Health Connect. Tente de novo.')}finally{hcRun=0}
 if(n&&!document.activeElement?.matches('input,select,textarea'))draw()}
let hcRun=0;
const LB=()=>({r:{on:false,h:'20:00'},v:{on:false,h:'21:00'},p:{on:false,h:'08:00',d:1},...S.lemb});
async function agenda(pedir){if(!N)return true;const l=LB(),on=l.r.on||l.v.on||l.p.on;if(on){let s=(pedir?await N.Notif.requestPermissions():await N.Notif.checkPermissions()).display;if(s!='granted')return false}
 await N.Notif.cancel({notifications:[{id:1},{id:2},{id:3}]}).catch(()=>{});const t=(h,x={})=>{const[a,b]=h.split(':').map(Number);return{on:{hour:a,minute:b,...x},allowWhileIdle:true}},b=S.bicho?.nome||'Capi',q=[];
 if(l.r.on)q.push({id:1,title:'Como foi seu dia?',body:`${b} está esperando você registrar as refeições.`,schedule:t(l.r.h)});
 if(l.v.on)q.push({id:2,title:'Seu horário mais difícil',body:'Se for fome, coma. Seu plano está no radar.',schedule:t(l.v.h)});
 if(l.p.on)q.push({id:3,title:'Dia de medir',body:'Uma vez por semana basta.',schedule:t(l.p.h,{weekday:l.p.d})});
 if(q.length)await N.Notif.schedule({notifications:q});return true}
MAIS.splice(3,0,['relogio','Relógio e saúde','Mi Fitness, Samsung Health'],['lemb','Lembretes','Notificações no celular']);
Object.assign(X,{
relogio:()=>T0('Relógio e saúde')+`<p style="clear:both">O app do seu relógio (Mi Fitness, Samsung Health ou outro) passa os dados para o Health Connect. O Meu prato só lê passos, sono, treinos, peso, gordura corporal e metabolismo basal, e guarda tudo neste celular. Músculo e água da bioimpedância você digita, porque o Health Connect não os recebe por aqui.</p><h3>Antes de conectar</h3><ol><li>No <b>Mi Fitness</b>: abra Perfil, entre nas configurações ou em Dados de terceiros e ative o Health Connect.</li><li>No <b>Samsung Health</b>: abra Configurações e entre em Health Connect.</li><li>Permita gravar passos, sono, exercício e peso.</li><li>Volte aqui e toque em Conectar.</li></ol><button class="p full" data-a="hc">${hcOn()?'Atualizar agora':'Conectar'}</button>${hcOn()?'<p class="mut">Atualiza sozinho quando você abre o app.</p>':''}<button class="full" style="margin-top:8px" data-a="hcs">Abrir o Health Connect</button>`,
lemb(){const l=LB(),c=(k,t,x='')=>`<div class="card"><label class="ck"><input type="checkbox" id="l-${k}"${l[k].on?' checked':''}><span>${t}</span></label>${x}<label>Horário<input type="time" id="t-${k}" value="${esc(l[k].h)}" required></label></div>`;return T0('Lembretes')+`<form id="fl">${c('r','Registrar as refeições, todo dia')}${c('v','Antes do horário mais difícil, todo dia')}${c('p','Medir o peso, uma vez por semana',`<label>Dia<select id="l-d">${opt(DN.map((n,i)=>[i+1,n]),l.p.d)}</select></label>`)}<button class="p full">Salvar lembretes</button></form><p class="mut">O Android pode atrasar alguns minutos para poupar bateria.</p>`}});
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a=='hc')relogio(true);if(a=='hcs')N?.Health.openHealthConnectSettings().catch(()=>say('Não consegui abrir o Health Connect.'))});
document.addEventListener('submit',async e=>{if(e.target.id!='fl')return;const v=i=>document.getElementById(i),g=k=>({on:v('l-'+k).checked,h:v('t-'+k).value||'20:00'});const o={r:g('r'),v:g('v'),p:{...g('p'),d:+v('l-d').value}};clr('l-r','l-v','l-p','t-r','t-v','t-p','l-d');save('lemb',o);shut();draw();try{say(await agenda(true)?'Lembretes salvos.':'O Android não liberou as notificações. Ative nas configurações do app.')}catch{say('Não consegui agendar os lembretes.')}});
N?.App.addListener('backButton',()=>{if(sh)shut();else if(tab!='hoje'&&S.perfil)go('hoje');else N.App.exitApp()});
N?.App.addListener('resume',()=>{if(hcOn()&&S.perfil)relogio()});
setTimeout(()=>{if(hcOn()&&S.perfil)relogio();if(S.lemb)agenda().catch(()=>{})},1500);

// Produto embalado: consulta o Open Food Facts pelo código de barras
async function produto(){if(!N||ai.busy)return;let c;try{c=(await N.Leitor.scanBarcode({hint:17,scanInstructions:'Aponte para o código de barras',scanButton:false,scanText:' ',cameraDirection:1,scanOrientation:1})).ScanResult}catch{return}
 c=String(c||'').trim();if(!/^\d{8,14}$/.test(c)){ai.err='Esse código não é de um produto. Tente o código de barras com números.';return sheet()}
 ai={busy:1};sheet();try{const r=await N.Http.get({url:`https://world.openfoodfacts.org/api/v2/product/${c}.json?fields=product_name,product_name_pt,brands,nutriments`,headers:{'User-Agent':'MeuPrato/1.0 (https://github.com/donips213/meu-prato)'},connectTimeout:12000,readTimeout:12000}),d=typeof r.data=='string'?JSON.parse(r.data):r.data,p=d?.product,u=p?.nutriments||{},q=k=>{const v=num(u[k+'_100g']);return okn(v,0,1000)?v:0};
  const kc=num(u['energy-kcal_100g'])||num(u.energy_100g)/4.184,n=String(p?.product_name_pt||p?.product_name||'').slice(0,70);
  if(!p||r.status==404)ai={err:'Produto não encontrado. Use "Digitar calorias" com os dados do rótulo.'};else if(!n||!okn(kc,0,950))ai={err:'O produto existe, mas sem calorias confiáveis. Use os dados do rótulo.'};
  else{ai={al:[n+(p.brands?' ('+String(p.brands).split(',')[0].slice(0,30)+')':''),Math.round(kc),q('proteins'),q('carbohydrates'),q('fat'),'Open Food Facts, confira no rótulo']};clr('ag')}
 }catch{ai={err:'Não consegui consultar agora. Confira a internet.'}}if(sh)sheet()}
document.addEventListener('click',e=>{if(e.target.closest('[data-a=cod]'))produto()});

// Cópia automática semanal em Documentos/Meu prato
const BKC=()=>({on:true,...JSON.parse(localStorage.getItem('bkcfg')||'{}')}),setBK=o=>localStorage.setItem('bkcfg',JSON.stringify({...BKC(),...o}));
async function copiaArq(forca){if(!N||!S.perfil||UP&&!forca)return false;const c=BKC();if(!forca&&(!c.on||(c.d&&shift(c.d,7)>iso())))return false;
 const h=new Date(),nome=`meu-prato-${iso()}-${String(h.getHours()).padStart(2,'0')}${String(h.getMinutes()).padStart(2,'0')}.json`,D={directory:'DOCUMENTS'};
 await N.Arq.writeFile({path:'Meu prato/'+nome,data:copia(),encoding:'utf8',recursive:true,...D});const l=[...(c.l||[]).filter(x=>x!=nome),nome];
 while(l.length>4){const v=l.shift();await N.Arq.deleteFile({path:'Meu prato/'+v,...D}).catch(()=>{})}setBK({d:iso(),l});return true}
const bk0=X.backup;X.backup=()=>{const c=BKC();return bk0().replace('<h3 style="margin-top:22px">Restaurar</h3>',`<h3 style="margin-top:22px">Cópia automática</h3><label class="ck"><input type="checkbox" id="bkon"${c.on?' checked':''}>Salvar toda semana na pasta Documentos</label><p class="mut">${c.d?'Última: '+br(c.d)+'. ':''}Fica em Documentos/Meu prato, sem senha, e continua lá se você desinstalar o app. Guarda as 4 mais recentes.</p><button class="full" data-a="bkn">Salvar uma cópia agora</button><h3 style="margin-top:22px">Restaurar</h3>`)};
document.addEventListener('change',e=>{if(e.target.id=='bkon'){clr('bkon');setBK({on:e.target.checked});sheet()}});
document.addEventListener('click',async e=>{if(!e.target.closest('[data-a=bkn]'))return;try{await copiaArq(true);say('Cópia salva em Documentos/Meu prato.')}catch{ai.err='Não consegui salvar o arquivo. Use "Copiar meus dados".'}if(sh?.t=='backup')sheet()});
const autoBK=()=>copiaArq().catch(()=>{});setTimeout(autoBK,4000);N?.App.addListener('resume',autoBK);
