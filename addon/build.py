#!/usr/bin/env python3
"""Makes the published page: the graphics-enhanced build plus the add-on in this folder.
Run `python3 addon/build.py`. Do not run `npm run build` for publishing: it would rebuild
from the old sources and lose the enhanced graphics."""
import sys, pathlib
here = pathlib.Path(__file__).resolve().parent
root = here.parent
page = (here/'base.html').read_text(encoding='utf-8')

# The names on the right are those of the minified game inside base.html.
glue = '''
{const __tears={V:W,Mesh:ie,Group:he,Std:Pe,Basic:We,Box:Cn,Cyl:Hn,Sphere:_n,Torus:rs,DoubleSide:bn,Additive:qn,
 scene:$e,player:Ut,keys:je,crowd:vn,land:pn,blocks:pe,sites:ro,towns:Q0,STREET:Jt,
 get active(){return we},get deep(){return Gt.active},get driving(){return !!Se.driving},get wiped(){return Y0},
 get chased(){return !!pn.level||!!Je.raid},get haste(){return Je.haste},
 toast:t=>$t.toast(t),sound:(...a)=>Ze(...a),announce:(a,b)=>Je.announce(a,b),ask:(...a)=>Je.ask(...a),chest:()=>Je.chest("boss"),
 heal(){Oe=Le.maxHp;cs()},reward(screws,exp){$t.gain(screws);Le.earn(exp)&&ea()},
 onUpdate(f){const update=Wy;Wy=dt=>{update(dt);f(dt)}},onReset(f){const reset=lo;lo=again=>{reset(again);f(!again)}},
 debug:DEBUG};
(G=>{
ADDON
})(__tears)}
'''
debug = 'api=>{window.__t={...__tears,api,get hp(){return Oe},step(n){for(let i=0;i<n;i++)if(!$t.isOpen)Wy(1/60)},frame(){na(ls())},safeFresh(){Oe=Le.maxHp;ri=ao},level:Le,inv:$t,spree:Je,rides:Se,deepGame:Gt}}' if '--debug' in sys.argv else 'null'
glue = glue.replace('DEBUG', debug).replace('ADDON', (here/'tears.js').read_text(encoding='utf-8').replace('</script', '<\\/script'))

mark = 'document.querySelector("#preflight")?.remove();'
assert page.count(mark) == 1
page = page.replace(mark, mark+glue)
head = page.index('</head>')
page = page[:head]+'<style>'+(here/'tears.css').read_text(encoding='utf-8')+'</style>'+page[head:]
out = [pathlib.Path(sys.argv[sys.argv.index('--out')+1])] if '--out' in sys.argv else [root/'docs/index.html', root/'NIGHTFALL-RUNNER.html']
for path in out:
    path.write_text(page, encoding='utf-8')
    print(path, len(page)//1024, 'KB')
