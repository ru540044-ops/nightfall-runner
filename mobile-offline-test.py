from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':740,'height':360},is_mobile=True,has_touch=True)
 page.set_default_timeout(160000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.route('http://localhost:5173/standalone',lambda route:route.fulfill(path='NIGHTFALL-RUNNER.html',content_type='text/html'))
 page.goto('http://localhost:5173/standalone')
 page.wait_for_selector('canvas')
 page.screenshot(path='review/mobile-offline.jpg')
 page.tap('#menu > button:first-of-type')
 c=page.context.new_cdp_session(page)
 r=page.locator('#pad').bounding_box()
 point={'x':r['x']+r['width']/2,'y':r['y']+12,'id':1}
 c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[point]))
 page.wait_for_function("parseInt(document.querySelector('#marker span').textContent)<76")
 c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 page.tap('#Pause')
 page.wait_for_selector('#menu > button:first-of-type')
 print('Distance',page.locator('#marker span').text_content(),'Pause',page.locator("#menu > button:first-of-type").text_content(),errors)
 assert not errors
 b.close()
