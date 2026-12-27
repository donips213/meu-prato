// Substitui, no celular, os recursos que o app usa dentro do Claude.
(()=>{const P=window.capacitorExports?.registerPlugin,K='mp:',cbs=[];
window.NATIVO=P?{Health:P('Health'),Notif:P('LocalNotifications'),App:P('App'),Voz:P('TextToSpeech'),Leitor:P('CapacitorBarcodeScanner'),Http:P('CapacitorHttp'),Arq:P('Filesystem'),Comp:P('Share'),Wid:P('WidgetCapi'),compartilhaArq:async(n,b)=>{const f=await NATIVO.Arq.writeFile({path:n,data:b,directory:'CACHE'});await NATIVO.Comp.share({title:'Relatório',files:[f.uri]})},compartilha:async u=>{const f=await NATIVO.Arq.writeFile({path:'meu-mes.jpg',data:u.split(',')[1],directory:'CACHE'});await NATIVO.Comp.share({title:'Meu mês',files:[f.uri]})}}:null;
const all=()=>Object.keys(localStorage).filter(k=>k.startsWith(K)).map(k=>({id:k.slice(K.length),data:()=>JSON.parse(localStorage.getItem(k))}));
const fire=()=>cbs.forEach(f=>f({metadata:{fromCache:false},docs:all()}));
const db={doc:p=>{const k=K+p.split('/').pop();return{set:async v=>{localStorage.setItem(k,JSON.stringify(v));fire()},delete:async()=>{localStorage.removeItem(k);fire()}}},collection:()=>({onSnapshot:f=>{cbs.push(f);setTimeout(()=>f({metadata:{fromCache:false},docs:all()}),0)}})};
const F={},idb=()=>new Promise((r,j)=>{const q=indexedDB.open('fotos',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(m,f)=>{const d=await idb();return new Promise((r,j)=>{const t=d.transaction('f',m),q=f(t.objectStore('f'));t.oncomplete=()=>r(q?.result);t.onerror=()=>j(t.error)})};
window.FT=id=>F[id]||'';
const assets=async()=>{const ks=await tx('readonly',s=>s.getAllKeys()),vs=await tx('readonly',s=>s.getAll());ks.forEach((k,i)=>F[k]=URL.createObjectURL(vs[i]));return{upload:async b=>{const id=Date.now().toString(36);await tx('readwrite',s=>s.put(b,id));F[id]=URL.createObjectURL(b);return{id}},delete:async id=>{await tx('readwrite',s=>s.delete(id));delete F[id]}}};
const tts=()=>window.NATIVO&&{speak:t=>NATIVO.Voz.speak({text:t,lang:'pt-BR',rate:1}),stop:()=>NATIVO.Voz.stop().catch(()=>{})};
window.claude={use:async n=>n=='db'?db:n=='user'?{id:async()=>'local'}:n=='assets'?assets():n=='tts'?tts():n=='sample'?window.IANAT||null:null}})();
