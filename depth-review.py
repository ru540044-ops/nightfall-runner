from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
n=int(sys.argv[1])
w,h=map(int,sys.argv[2].split('x'))
scenes=list(map(int,sys.argv[3:]))
out=Path('deep-review')/str(n)
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1)
 page.set_default_timeout(150000)
 errs=[]
 page.on('pageerror',lambda e:errs.append(str(e)))
 page.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
 page.add_init_script("window.addEventListener('error',()=>window.bootError=true)")
 page.goto('http://127.0.0.1:5173/?review',wait_until='networkidle')
 page.wait_for_function("typeof window.frame=='function'|| !!window.bootError",timeout=75000)
 if errs:raise Exception(errs)
 for i in scenes:
  page.evaluate('i=>window.frame(i)',i)
  page.screenshot(path=str(out/f'{i}.jpg'),quality=95)
 b.close()
 assert not errs,errs
