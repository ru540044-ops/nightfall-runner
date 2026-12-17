#!/usr/bin/env python3
"""map-editor.html を 1 ファイルに組み立てる。使い方: python3 build_editor.py <出力先>
editor/*.js と addons/map-schema.js を依存順に連結し、import/export を除去して 1 つのスクリプトにする。"""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent
ORDER = ['addons/map-schema.js', 'editor/model.js', 'editor/view.js', 'editor/main.js']

def strip(src):
    src = re.sub(r'^import\s[^;]*?from\s+[\'"][^\'"]+[\'"];?\s*$', '', src, flags=re.M)
    return re.sub(r'^export\s+', '', src, flags=re.M)

def main(out):
    js = '\n'.join(strip((root / p).read_text(encoding='utf-8')) for p in ORDER)
    if re.search(r'^\s*(import|export)\s', js, flags=re.M):
        sys.exit('import/export が残っています')
    html = (root / 'editor/template.html').read_text(encoding='utf-8')
    css = (root / 'editor/editor.css').read_text(encoding='utf-8')
    for tag, body in (('/*CSS*/', css), ('/*JS*/', '(function(){"use strict";\n' + js + '\n})();')):
        if html.count(tag) != 1:
            sys.exit(f'テンプレートの {tag} が 1 つではありません')
        html = html.replace(tag, body.replace('</script', '<\\/script'))
    p = pathlib.Path(out); p.parent.mkdir(parents=True, exist_ok=True); p.write_text(html, encoding='utf-8')
    print(f'[editor] OK -> {p} ({p.stat().st_size / 1024:.0f} KB)')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else str(root / 'release/map-editor.html'))
