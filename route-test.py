from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
 page.set_default_timeout(90000)
 page.on('console',lambda e:print(e.text[:450]))
 page.on('pageerror',lambda e:print(e))
 page.goto('http://127.0.0.1:5173/?review-test')
 page.evaluate("import('/motion-test.js')")
 # Chromium multi-touch stream, with times stepped explicitly for repeatable physics
 c=page.context.new_cdp_session(page)
 page.locator('#menu > button:first-of-type').tap()
 def center(sel):
  r=page.locator(sel).bounding_box()
  return r['x']+r['width']/2,r['y']+r['height']/2
 def send(kind,*points):
  c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=y,id=j) for j,(x,y) in enumerate(points)]))
 def tick(n):
  return page.evaluate('n=>testGame.advance(n)',n)
 x,y=center('#pad')
 send('touchStart',(x,y))
 send('touchMove',(x,y-45))
 send('touchStart',(x,y-45),center('#ShiftLeft'))
 send('touchEnd')
 send('touchStart',(x,y-45))
 assert tick(40)['z']<2
 send('touchStart',(x,y-45),(430,143))
 send('touchMove',(x,y-45),(473,134))
 send('touchStart',(x,y-45),(473,134),center('#Space'))
 info=tick(8)
 assert info['y']>.5 and info['yaw']<-.1 and info['speed']>8,info
 send('touchEnd')
 print('3 touches, sprint, movement, look, jump OK')
 page.tap('#KeyF')
 assert tick(1)['uv']
 page.tap('#KeyF')
 page.evaluate('testGame.place(0,0,6)')
 send('touchStart',(x,y-45))
 tick(20)
 send('touchStart',(x,y-45),center('#KeyC'))
 assert tick(4)['slide']>0
 send('touchEnd')
 page.evaluate('testGame.place(0,1,-37)')
 tick(1)
 send('touchStart',center('#KeyE'))
 assert tick(2)['ride']
 send('touchEnd')
 tick(145)
 print('slide, UV, cable OK')
 page.evaluate('testGame.place(0,-4,-71)')
 info=tick(3)
 assert info['checkpoint']==1 and info['safe'],info
 page.evaluate('testGame.place(0,-15,-80)')
 assert tick(1)['z']==-72
 page.evaluate('testGame.place(0,-4,-86)')
 assert tick(2760)['z']==-72
 page.evaluate('testGame.place(0,-3,-135)')
 assert tick(2)['checkpoint']==2
 page.evaluate('testGame.place(0,-8,-202)')
 info=tick(80)
 assert info['hp']<100,info
 page.evaluate('testGame.place(0,-8,-212)')
 assert tick(1)['won']
 print('immunity timeout, checkpoint, fall, attack, extraction OK')
 page.tap('#menu > button:first-of-type')
 page.tap('#Pause')
 assert page.locator('#menu').is_visible()
 page.tap('#restart')
 assert tick(1)['checkpoint']==0
 print('pause + restart OK')
 page.evaluate('testGame.place(0,0,6)')
 page.tap('#Strike')
 miss=tick(12)
 assert miss['hits']==0 and not miss['frozen'],miss
 tick(26)
 page.evaluate('testGame.encounter()')
 page.tap('#Strike')
 hit=tick(12)
 assert hit['hits']==1 and hit['frozen'] and hit['hp']==100,hit
 freeze=tick(2)
 assert freeze['frozen'] and hit['immune']==freeze['immune'],freeze
 tick(24)
 page.tap('#Strike')
 second=tick(12)
 assert second['dead']==1,second
 print('strike, miss, hit stop, second hit OK')
 page.evaluate('testGame.place(0,1,-37)')
 tick(1)
 page.tap('#KeyE')
 tick(150)
 page.tap('#KeyC')
 roll=tick(14)
 assert roll['boost']>1 and roll['speed']>10,roll
 print('zipline landing roll',roll['speed'])
 page.evaluate('testGame.place(0,1,-37)')
 tick(1)
 page.tap('#KeyE')
 normal=tick(164)
 assert not normal['boost'],normal
 print('unassisted landing OK')

 # Follow the bridge from the original starting roof, use the same movement path as gameplay.
 page.tap('#restart') if page.locator('#menu').is_visible() else None
 page.evaluate('testGame.place(0,0,6); testGame.bearing(Math.PI)')
 send('touchStart',(x,y-45))
 info=tick(145)
 assert info['deep'] and info['y']<0,info
 send('touchEnd')
 page.tap('#Space')
 info=tick(22)
 assert info['glide'],info
 info=tick(1100)
 assert info['ground'] and info['y']<-64,info
 print('roof to shaft, glide and landing OK')
 page.tap('#KeyG')
 info=tick(75)
 assert info['flowers']>=1,info
 page.evaluate('testGame.underground(0,5)')
 info=tick(4)
 assert info['safe'] and info['roots']==1,info
 immune=info['immune']
 page.evaluate('testGame.underground(6,13)')
 info=tick(60)
 assert info['immune']<immune-5 and info['hp']<95,info
 page.evaluate('testGame.underground(0,5)')
 after=tick(80)
 assert after['immune']>info['immune'],after
 print('flare, UV root, miasma and healing OK')
 page.evaluate('testGame.underground(-26,-29)')
 info=tick(2)
 assert info['roots']==2 and info['safe'],info
 page.evaluate('testGame.underground(26,-26)')
 info=tick(2)
 assert info['roots']==3 and info['safe'],info
 page.evaluate('testGame.underground(0,11);testGame.aim(Math.PI,1.32)')
 page.keyboard.down('Shift')
 page.keyboard.press('g')
 page.keyboard.up('Shift')
 info=tick(85)
 assert info['flowers']>=2 and info['height']> -52,info
 print('all roots and ceiling adhesion OK')

 page.tap('#Pause')
 page.tap('#breach')
 info=tick(3)
 assert not info['deep'] and info['z']>8 and info['roots']==3 and info['flowers']>=1,info
 print('return to city and persistence OK')
 flowers=info['flowers']
 page.evaluate('testGame.aim(0,-.77)')
 page.tap('#KeyG')
 info=tick(42)
 assert info['flowers']==flowers+1 and info['height']>0,info
 print('city flare OK')
 page.tap('#Pause')
 page.tap('#restart')
 page.evaluate('testGame.underground(-3,17)')
 page.tap('#KeyF')
 info=tick(16)
 assert info['hits']>0 and info['hp']==100 and not info['safe'],info
 page.tap('#KeyF')
 info=tick(120)
 assert info['hp']<100,info
 print('mutant UV reaction and pursuit OK')
 for width,height in [(320,568),(390,844),(568,320),(844,390),(768,1024),(1024,768)]:
  page.set_viewport_size(dict(width=width,height=height))
  overlap=page.evaluate("""()=>{
   const nodes=[...document.querySelectorAll('nav button,#pad')].filter(e=>e.offsetWidth)
   return nodes.filter(e=>{
    const b=e.getBoundingClientRect()
    if(b.top<0||b.left<0||b.bottom>innerHeight+1||b.right>innerWidth+1||b.width<44)return true
    return nodes.some(other=>{
     if(other===e)return false
     const a=other.getBoundingClientRect()
     return Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)<(a.width+b.width)/2
    })
   }).map(e=>e.id)
  }""")
  assert not overlap,(width,height,overlap)
 print('six touch viewports OK')
 b.close()
