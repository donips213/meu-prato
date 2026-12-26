#!/usr/bin/env python3
"""Gera www/ a partir de src/app.html (a mesma página do app) e das partes nativas."""
import pathlib,shutil
R=pathlib.Path(__file__).parent;W=R/'www';W.mkdir(exist_ok=True);s=(R/'src/app.html').read_text()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]);s=s.replace(a,b)
r('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&display=swap">','<style>@font-face{font-family:Figtree;src:url(figtree.woff2) format("woff2");font-weight:300 900;font-display:swap}</style><script src="capacitor.js"></script><script src="shim.js"></script>')
r('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover')
r('<main id="app">','<style>.top{padding-top:calc(24px + var(--safe-area-inset-top,env(safe-area-inset-top,0px)))}nav{bottom:calc(10px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))!important}body{padding-bottom:calc(110px + var(--safe-area-inset-bottom,0px))!important}#msg{bottom:calc(104px + var(--safe-area-inset-bottom,0px))!important}dialog{padding-bottom:calc(28px + var(--safe-area-inset-bottom,0px))!important}</style><main id="app">')
r('/_blob/${encodeURIComponent(f.id)}','${FT(f.id)}')
r('Importar do relógio</button></div>`:""}','Importar do relógio</button></div>`:`<button class="full" style="margin-top:10px" data-a="sh" data-t="relogio">Relógio e saúde</button>`}')
r('Seus dados ficam na sua conta.','Seus dados ficam neste celular.')
r('Só você vê, enquanto não compartilhar o app. Se um dia compartilhar, apague as fotos antes.','As fotos ficam só neste celular.')
r('A história precisa do Claude, que não está disponível agora. O mapa e os chefões continuam funcionando.','A história escrita pelo Claude ainda não está na versão Android. O mapa e os chefões funcionam normalmente.')
r('No caminho há cidades, uma história e chefões','No caminho há cidades, cartões-postais e chefões')
r("const route=()=>",(R/'src/nativo.js').read_text()+"const route=()=>")
(W/'index.html').write_text(s);shutil.copy(R/'src/shim.js',W);shutil.copy(R/'src/privacypolicy.html',W)
shutil.copy(R/'node_modules/@capacitor/core/dist/capacitor.js',W)
f=next((R/'node_modules/@fontsource-variable/figtree').rglob('*latin-wght-normal.woff2'));shutil.copy(f,W/'figtree.woff2')
