from playwright.sync_api import sync_playwright
import sys,os
out='review/'+sys.argv[1]
os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':960,'height':540})
 page.on('pageerror',lambda e: print(e))
 page.on('console',lambda m: print(m.text[:900]) if m.type=='error' else None)
 page.goto('http://localhost:5173/',wait_until='networkidle')
 for i,name in enumerate(['day','jump','uv','infected']):
  page.evaluate('i=>window.frame(i)',i)
  page.screenshot(path=f'{out}/{name}.jpg',quality=92)
 page.evaluate("import('/motion-test.js')")
 print('motion pass')
 b.close()
