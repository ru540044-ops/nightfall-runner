"""縦画面のボタンの置き直し（hud-portrait.js）の差し込み。patch.py から呼ぶ。横画面の位置は変えない。"""


def hud_script(wrap):
    return ',NRHUDP=' + wrap('hud-portrait.js', ['installPortrait'])


HUD_BOOT = 'NRHUDP.installPortrait({doc:document,win:window});'
