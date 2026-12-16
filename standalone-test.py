"""Run the packed HTML without Vite, external assets or development hooks."""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':700,'height':350},is_mobile=True,has_touch=True)
 page.set_default_timeout(180000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 url='http://localhost:5173/standalone'
 def local(route):
  if route.request.url!=url:
   errors.append(route.request.url)
   return route.abort()
  route.fulfill(path='NIGHTFALL-RUNNER.html',content_type='text/html')
 page.route('**/*',local)
 page.goto(url,timeout=180000)
 page.wait_for_selector('canvas')
 assert page.evaluate("!window.frame && !window.testGame")
 page.screenshot(path='deep-review/start.jpg')
 page.tap('#breach')
 page.wait_for_function("document.querySelector('section b').textContent==='THE BREACH'")
 page.wait_for_selector('#KeyG')
 page.tap('#Pause')
 page.wait_for_selector('#menu')
 page.screenshot(path='deep-review/bridge.jpg')
 assert not errors,errors
 print("Standalone touchscreen menu, breach shortcut and pause OK")
 browser.close()
