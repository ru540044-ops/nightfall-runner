from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':800,'height':450})
 page.set_default_timeout(90000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.route('http://localhost:5173/standalone',lambda route:route.fulfill(path='NIGHTFALL-RUNNER.html',content_type='text/html'))
 page.goto('http://localhost:5173/standalone')
 page.wait_for_selector('canvas')
 page.screenshot(path='review/offline.jpg')
 page.click('button')
 page.keyboard.down('Shift')
 page.keyboard.down('w')
 page.wait_for_function("parseInt(document.querySelector('#marker span').textContent)<76")
 page.keyboard.up('w')
 page.keyboard.up('Shift')
 page.keyboard.press('Escape')
 page.wait_for_selector('button')
 print('Distance',page.locator('#marker span').text_content(),'Pause',page.locator("#menu > button:first-of-type").text_content(),errors)
 assert not errors
 b.close()
