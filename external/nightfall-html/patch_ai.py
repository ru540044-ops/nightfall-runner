"""AI と未来の街の差し込み（addons/ai-*.js・future-*.js）。patch.py から、patch_pc の後に呼ぶ。
街の建物は組み直さず、上に光の層を重ねるだけ。`?noai` を付けると層を出さない（重さの比較用）。"""
MODULES = ['ai-core.js', 'ai-talk.js', 'ai-app.js', 'future-plan.js', 'future-art.js', 'future-geo.js', 'future-view.js', 'future-fly.js', 'ai-main.js']
BOOT = ('if(!window.__nrAi&&window.__nrHome){window.__nrAi=NRAI.createAiCity({G,X:window.__nrX,kit:()=>({...NRX.kit(),InstAttr:Cf}),doc:document,storage:localStorage,yen:window.__nrHome.yen,'
        'bank:()=>window.__nrBank,mail:()=>window.__nrMail,ruin:()=>window.__nrRuin,cell:(i,j)=>no(i,j),road:NRCITY.roadAt,ladders:()=>Nl,boxes:()=>[...G.sites,...NRCITY.PLACES,{x0:-22,x1:2,z0:-82,z1:-58}],'
        'quality:()=>window.__nrQ?window.__nrQ.state.tier:0,enabled:()=>!/noai/.test(location.search)});window.__nrAi.bioLeft=()=>ri/ao}window.__nrAi&&window.__nrAi.tick(dt);')


def ai_script(wrap_many):
    return ',NRAI=' + wrap_many(MODULES, ['createAiCity'])


def patch_ai(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'ai ' + label)
    html = s('window.__nrRuin&&window.__nrRuin.kill(n),', 'window.__nrRuin&&window.__nrRuin.kill(n),window.__nrAi&&window.__nrAi.kill(n,(Ne[n.type]||Ne.walker).exp),', 'kill')
    html = s('s<.28?-1:6', 's<.28?-(window.__nrAi?window.__nrAi.bio:1):6', 'infection')
    return s('Sl.intensity*=t.hemi;', 'Sl.intensity*=t.hemi*(window.__nrAi?window.__nrAi.lift():1);', 'light')
