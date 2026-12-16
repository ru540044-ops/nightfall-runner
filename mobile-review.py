from playwright.sync_api import sync_playwright
import sys,os
n=int(sys.argv[1])
out=f'review/{n}'
os.makedirs(out,exist_ok=True)
layouts=[(844,390),(390,844),(1024,768),(740,360),(820,1180),(667,375),(932,430),(1024,768)]
scenes=[[0,2],[0,3],[4,5],[6,7],[8,3],[9,5],[10,11],[0,7]]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 w,h=layouts[n-11]
 page=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=1)
 page.set_default_timeout(100000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
 page.goto('http://127.0.0.1:5173/?review',wait_until='networkidle')
 for i in scenes[n-11]:
  page.evaluate('i=>window.frame(i)',i)
  page.screenshot(path=f'{out}/{i}.jpg',quality=92)
 print(errors)
 assert not errors
 b.close()
