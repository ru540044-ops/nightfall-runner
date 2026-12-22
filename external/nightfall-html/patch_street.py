"""街の見た目（昼の日陰の光・昼は乾いた路面・小さい部品の木目と汚れ・血の跡）の差し込み。patch.py から呼ぶ。
どれも見た目だけ。当たり判定・敵・明るさの判定（感染）は変えない。?nogfx で元の見た目に戻る。"""


def street_script(wrap_many):
    return (',NRSTREET=' + wrap_many(['street-noise.js', 'street-detail.js', 'blood-splat.js'], ['createNoise', 'detail', 'kit', 'createBlood'])
            + ',NRSTA={value:/nogfx/.test(location.search)?0:1},NRSTN={value:NRSTREET.createNoise(fr,document)}')


def patch_street(html, sub_once):
    # 塀・板・枠・箱・管: 共有の材質 2 つに、実寸の木目と汚れを足す
    use = ',NRSTA,NRSTN)'
    html = sub_once(html, 'a=new Pe({metalness:.65,roughness:.4}),l=new Pe,h=new Pe({emissive:8724479,', 'a=NRSTREET.detail(new Pe({metalness:.65,roughness:.4})' + use + ',l=NRSTREET.detail(new Pe' + use + ',h=new Pe({emissive:8724479,', 'street detail')
    # 集落の家・塀・テント: 部品ごとに引き伸ばされていた絵を実寸にして、汚れを足す
    html = sub_once(html, 'return kc={wood:n(16777215,{map:Ci("wood")})', 'return kc=NRSTREET.kit({wood:n(16777215,{map:Ci("wood")})', 'camp kit')
    html = sub_once(html, 'flame:n(16757051,{emissive:16734736,emissiveIntensity:3})}}function jM(', 'flame:n(16757051,{emissive:16734736,emissiveIntensity:3})}' + use + '}function jM(', 'camp kit end')
    # 路面: 昼は湿った色とつやも減らす（nrWet がマイナスの時だけ。夜は元のまま）
    html = sub_once(html, 'float damp=1.-smoothstep(.046,.116,basin);', 'float damp=(1.-smoothstep(.046,.116,basin))*clamp(1.+nrWet*9.,.25,1.);', 'road dry')
    # 血: 丸い板 24 枚 → 飛び散った形（InstancedMesh 1 つ）
    return sub_once(html, 'function Ry(n){', 'function Ry(n){if(!/nogfx/.test(location.search))return window.__nrBlood=NRSTREET.createBlood({three:{Inst:Pi,Plane:ho,Std:Pe,Texture:fr,Attr:Cf},scene:n,doc:document,'
                    'solids:()=>pe,agents:()=>window.__nrX?window.__nrX.agents()||[]:[],eye:()=>Ut.p});', 'blood')
