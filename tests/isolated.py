"""Run from project root. Set CHROMIUM_SHELL to a local headless shell, optionally D5_HTML and D5_CSS to lecture copies."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,re,tempfile,json,base64
D=Path('dist/YSYX-Margin')
url='https://ysyx.oscc.cc/docs/2407/d/5.html'
if os.getenv('D5_HTML'):
 html=re.sub(r'<script\b.*?</script>|<link[^>]*(?:modulepreload|preload)[^>]*>','',Path(os.environ['D5_HTML']).read_text(),flags=re.S)
else:
 html="""<style>main{width:min(720px,85vw);margin:auto;padding-top:320px;line-height:28px}body{height:3000px}</style><main><h1>D5 测试</h1><h2>输入输出</h2><p>对于RISC-V架构，示例通过<code>MMIO</code>连接设备。练习：查看读取和写入。</p><p>关于设备，思考如何访问时钟。</p></main>"""
def route(r):
 if r.request.resource_type=='document':r.fulfill(body=html,content_type='text/html; charset=utf-8')
 elif r.request.resource_type=='stylesheet' and 'style.' in r.request.url and os.getenv('D5_CSS'):r.fulfill(path=os.environ['D5_CSS'],content_type='text/css')
 else:r.fulfill(status=200,body='')
errors=[]
with sync_playwright() as p:
 c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),headless=True,executable_path=os.getenv('CHROMIUM_SHELL'),args=['--no-sandbox'],viewport={'width':1890,'height':960},accept_downloads=True)
 c.route('**/*',route);c.set_default_timeout(3500)
 init="""(()=>{
 let receive;
 const saved=()=>JSON.parse(localStorage.getItem('DB')||'{}');
 const writes=window.writes=[];
 const listeners=new Set();window.syncDB=(...args)=>listeners.forEach(f=>f(...args));const chrome=window.mockAPI={runtime:{id:'ext',onMessage:{addListener:f=>receive=f},sendMessage:m=>new Promise(resolve=>receive(structuredClone(m),{id:'ext',url:location.href},resolve))},storage:{local:{
  get:async k=>{const obj=saved();return k===null?obj:Object.fromEntries([k].flat().filter(x=>Object.hasOwn(obj,x)).map(x=>[x,obj[x]]))},
  getKeys:async()=>Object.keys(saved()),
  remove:async k=>{const data=saved(); delete data[k];localStorage.setItem('DB',JSON.stringify(data))},
  set:async data=>{writes.push(Object.keys(data));localStorage.setItem('DB',JSON.stringify({...saved(),...data}));window.syncDB?.(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{newValue:structuredClone(v)}])),'local')}
 },onChanged:{addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f)}}};
 window.addEventListener('storage',e=>{if(e.key==='DB'&&e.newValue){const old=JSON.parse(e.oldValue||'{}');const data=JSON.parse(e.newValue);window.syncDB?.(Object.fromEntries(Object.entries(data).filter(([k,v])=>JSON.stringify(old[k])!==JSON.stringify(v)).map(([k,v])=>[k,{newValue:v}])),'local')}});
 Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}});
 document.addEventListener('DOMContentLoaded',()=>{"""+(D/'worker.js').read_text()+"""
 });
 document.addEventListener('DOMContentLoaded',()=>{""" +(D/'margin.js').read_text()+"});})();"

 if os.getenv('AUTOFOLD722'):
  init=init.replace("const saved=()=>JSON.parse(localStorage.getItem('DB')||'{}');","const saved=()=>({'margin7:display:reading:mode':'show',...JSON.parse(localStorage.getItem('DB')||'{}')});")
 t=c.new_page()
 t.on('pageerror',lambda e:print('Page error',e))
 t.on('console',lambda e:print('Console',e.text[:500]) if e.type=='error' else None)
 cdp=c.new_cdp_session(t)
 cdp.send('Page.enable')
 cdp.send('Runtime.enable')
 worlds=[]
 cdp.on('Runtime.executionContextCreated',lambda event:worlds.append(event['context']) if event['context']['name']=='margin-tests' else None)
 cdp.send('Page.addScriptToEvaluateOnNewDocument',{'source':init,'worldName':'margin-tests'})
 t.goto(url);t.wait_for_timeout(450)
 def ev(code):
  result=cdp.send('Runtime.evaluate',{'contextId':worlds[-1]['id'],'expression':code,'returnByValue':True})
  if 'exceptionDetails' in result:raise ValueError(result)
  return result['result'].get('value')
 assert t.locator('ysyx-margins').count()==1
 assert t.evaluate('document.querySelector("ysyx-margins").shadowRoot === null')
 print('PASS isolated and closed')
 a=t.locator('p').filter(has_text='对于RISC-V架构').first
 rect=a.bounding_box()
 if os.getenv('REAL727') or os.getenv('WRITING6') or os.getenv('AUTOFOLD722') or os.getenv('READ725'):
  # Access the real closed controls through the browser's accessibility tree.
  def button(name):
   nodes=cdp.send('Accessibility.getFullAXTree')['nodes']
   for n in nodes:
    if n.get('role',{}).get('value')=='button' and n.get('name',{}).get('value')==name:
     quad=cdp.send('DOM.getBoxModel',{'backendNodeId':n['backendDOMNodeId']})['model']['border']
     t.mouse.click((quad[0]+quad[4])/2,(quad[1]+quad[5])/2);t.wait_for_timeout(320)
     return
   raise AssertionError(name)
  if os.getenv('REAL727'):
   def savedPaper():return ev("Object.values(JSON.parse(localStorage.DB)).find(n=>n.kind==='space')")
   t.evaluate("""()=>{
    const panel=document.createElement('div');panel.id='sample';panel.innerHTML='<h3>访存条件</h3><table><tr><th>功能</th><th>屏幕输出</th><th>文件输出</th></tr><tr><td>开关</td><td>CONFIG_SCREEN</td><td>CONFIG_FILE</td></tr></table><p><strong>对照</strong> <code>printf()</code></p>';document.body.append(panel)
    const range=new Range();range.selectNodeContents(panel);const s=window.getSelection();s.removeAllRanges();s.addRange(range)
   }""")
   t.keyboard.press('Control+c')
   t.evaluate("document.getElementById('sample').remove()")
   a=t.locator('p').filter(has_text='我们知道RISC-V处理器通过MMIO访问外设' if os.getenv('D5_HTML') else '对于RISC-V架构').first
   a.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})');t.wait_for_timeout(250)
   button('留白');a.click(position={'x':16,'y':9});t.wait_for_timeout(550)
   t.keyboard.press('Control+v');t.wait_for_timeout(850)
   n=savedPaper()
   assert any(x['type']=='table' for x in n['payload']['doc']['content']),str(n)[:470]
   # A long note must move the viewport to continue, including on the D5 stylesheet.
   t.keyboard.press('Control+End')
   t.keyboard.press('Enter')
   t.keyboard.insert_text('记录访存的地址和长度。'*330+'末行')
   t.wait_for_timeout(620)
   button('收起留白');t.wait_for_timeout(330)
   slot=t.locator('ysyx-space').first
   slot.scroll_into_view_if_needed()
   r=slot.bounding_box()
   t.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2);t.wait_for_timeout(510)
   assert not savedPaper()['layout']['collapsed']
   assert slot.bounding_box()['y'] < -100,slot.bounding_box()
   t.keyboard.insert_text('末尾补充')
   # Stay on this lecture. On the real D5 layout the left sidebar contains links to other pages.
   point=slot.evaluate("""slot=>{
    const box=slot.getBoundingClientRect()
    for(const x of [box.left-15,box.right+15])
     for(const y of [260,370,535]){
      const el=document.elementFromPoint(x,y)
      if(el && !el.closest('a,button,input,textarea,select,ysyx-margins'))return [x,y]
     }
   }""")
   assert point
   t.mouse.click(*point);t.wait_for_timeout(650)
   assert t.url==url,t.url
   n=savedPaper()
   assert n['layout']['collapsed'] and 'CONFIG_FILE' in n['payload']['text']
   assert n['payload']['text'].endswith('末行末尾补充'),n['payload']['text'][-140:]
   assert abs(slot.bounding_box()['y']-r['y'])<2,(slot.bounding_box(),r)
   print('PASS closed shadow root, Chromium clipboard table, center open, continue, click-away save and reading return')
   # Hit the actual footer through Chromium's accessibility tree, even if the
   # same button also appears in the sticky toolbar. No auto-scroll on click.
   for width,height in [(820,640),(390,740)]:
    t.set_viewport_size({'width':width,'height':height});t.wait_for_timeout(360)
    slot.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    t.wait_for_timeout(340)
    r=slot.bounding_box()
    t.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2);t.wait_for_timeout(520)
    assert not savedPaper()['layout']['collapsed']
    text='续写'+str(width)
    t.keyboard.insert_text(text);t.wait_for_timeout(540)
    bounds={}
    for node in cdp.send('Accessibility.getFullAXTree')['nodes']:
     if node.get('role',{}).get('value')!='button':continue
     name=node.get('name',{}).get('value')
     if name not in ('收起留白','＋ 添加'):continue
     quad=cdp.send('DOM.getBoxModel',{'backendNodeId':node['backendDOMNodeId']})['model']['border']
     bounds.setdefault(name,[]).append(quad)
    fold=max(bounds['收起留白'],key=lambda b:b[1])
    assert fold[5]<bounds['＋ 添加'][0][1]-6,bounds
    t.mouse.click((fold[0]+fold[4])/2,(fold[1]+fold[5])/2);t.wait_for_timeout(540)
    assert savedPaper()['layout']['collapsed'] and savedPaper()['payload']['text'].endswith(text)
    assert abs(slot.bounding_box()['y']-r['y'])<2,(slot.bounding_box(),r)
    print('PASS closed shadow footer above dock, direct click and return',width)
   exit()
  if os.getenv('READ725'):
   if os.getenv('D5_HTML'):
    a=t.locator('p').filter(has_text='我们知道RISC-V处理器通过MMIO访问外设').first
   a.evaluate('n=>n.scrollIntoView({block:"center",behavior:"instant"})');t.wait_for_timeout(320)
   r=a.bounding_box()
   t.mouse.dblclick(max(35,r['x']-75),r['y']+6);t.wait_for_timeout(440)
   t.keyboard.insert_text('双击新建的独立笔记')
   t.mouse.click(r['x']+16,r['y']+6);t.wait_for_timeout(640)
   def states():
    return [n.get('name',{}).get('value') for n in cdp.send('Accessibility.getFullAXTree')['nodes'] if not n.get('ignored')]
   assert '双击新建的独立笔记' not in states() and '标题' not in states()
   assert ev("!CSS.highlights.get('margin-recall-local')?.size && !CSS.highlights.get('margin-recall-term')?.size")
   assert ev("Object.values(JSON.parse(localStorage.DB)).some(n=>n.kind==='text'&&n.anchor.type==='page'&&!n.anchor.q)")
   button('索引');button('双击新建的独立笔记');assert '标题' in states()
   t.mouse.click(r['x']+16,r['y']+6);t.wait_for_timeout(550)
   assert '标题' not in states()
   a.evaluate("""n=>{const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let node;while(node=w.nextNode()){const at=node.data.indexOf('MMIO');if(at<0)continue;
    const r=new Range();r.setStart(node,at);r.setEnd(node,at+4);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
    n.dispatchEvent(new PointerEvent('pointerup',{button:0,bubbles:true}));break}}""")
   t.wait_for_timeout(280)
   button('记释义');t.keyboard.insert_text('通过访存指令读写设备寄存器');button('固定到底部')
   assert '跟随选词' in states()
   t.mouse.click(r['x']+12,r['y']+6);t.wait_for_timeout(680)
   assert ev("Object.values(JSON.parse(localStorage.DB)).some(n=>n.kind==='recall'&&n.payload.text.includes('访存指令'))")
   assert ev("JSON.parse(localStorage.DB)['margin7:display:recall:position']==='bottom'")
   print('PASS closed isolated world: detached note, index reveal, return, definition mode and auto save')
   exit()
  if os.getenv('AUTOFOLD722'):
   a.scroll_into_view_if_needed()
   point=a.bounding_box()
   t.mouse.dblclick(max(30,point['x']-85),point['y']+5);t.wait_for_timeout(500)
   title='一个个理解？ 访问内存'
   t.keyboard.insert_text(title);t.wait_for_timeout(550)
   if os.getenv('INSPECT'): t.screenshot(path='../testD5.png')
   button('收起')
   button(title)
   def actions():
    return [n.get('name',{}).get('value') for n in cdp.send('Accessibility.getFullAXTree')['nodes'] if n.get('role',{}).get('value')=='button']
   assert '保持展开' in actions(),actions()
   a.click(position={'x':26,'y':9});t.wait_for_timeout(280)
   assert title in actions() and '保持展开' not in actions()
   button(title);t.keyboard.press('Escape');t.wait_for_timeout(320)
   assert title in actions() and '保持展开' not in actions()
   print('PASS closed isolated world, real pointer events on summary, lecture click and Escape')
   exit()
  button('留白');a.click(position={'x':15,'y':10});t.wait_for_timeout(380)
  t.keyboard.press('Control+Alt+4');t.keyboard.insert_text('执行指令');t.keyboard.press('Enter')
  t.keyboard.type('```c');t.keyboard.press('Enter')
  t.keyboard.type('in');t.wait_for_timeout(170)
  def options():
   return [n.get('name',{}).get('value') for n in cdp.send('Accessibility.getFullAXTree')['nodes'] if n.get('role',{}).get('value')=='option']
  candidates=options()
  assert any(x and 'int' in x for x in candidates),candidates
  t.keyboard.press('Escape');t.wait_for_timeout(110)
  assert not [x for x in options() if x and 'int' in x]
  t.keyboard.type('t n = 16; // buffer')
  t.keyboard.press('Enter');t.keyboard.insert_text('····');t.keyboard.press('Enter')
  t.keyboard.insert_text('记录最近的指令')
  # Wait for the keyboard's scroll and asynchronous code highlighting to settle.
  t.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))')
  button('收起留白')
  n=ev("Object.values(JSON.parse(localStorage.DB)).find(n=>n.kind==='space')")
  assert n['layout']['collapsed'] and '记录最近的指令' in n['payload']['text'],n
  first=n['payload']['doc']['content'][0]
  assert first['type']=='heading' and first['attrs']['level']==4,n
  assert n['payload']['doc']['content'][1]['type']=='codeBlock',n
  assert n['payload']['doc']['content'][1]['content'][0]['text']=='int n = 16; // buffer',n
  assert n['payload']['doc']['content'][2]['content'][0]['text']=='记录最近的指令',n
  button('展开')
  print('PASS closed isolated world, Ctrl Alt 4, keyboard input, four-dot exit, prose and fold')
  exit()
 a.evaluate('''n=>{const r=document.createRange();r.setStart(n.firstChild,2);r.setEnd(n.firstChild,9);const s=getSelection();s.removeAllRanges();s.addRange(r);n.dispatchEvent(new PointerEvent("pointerup",{button:0,bubbles:true}))}''')
 t.wait_for_timeout(270)
 pos=t.evaluate('''()=>{const r=getSelection().getRangeAt(0).getClientRects()[0];return [r.left+17,r.top-23]}''')
 t.mouse.click(*pos);t.wait_for_timeout(240)
 assert ev("CSS.highlights.get('ysyx-v3-marker-0').size===1")
 t.mouse.dblclick(405,rect['y']+5);t.wait_for_timeout(220)
 t.keyboard.insert_text('MMIO｜设备地址映射');t.keyboard.press('Control+Enter');t.wait_for_timeout(300)
 t.mouse.move(1495,rect['y'])
 ev('''(()=>{const d=new DataTransfer();d.setData("text/plain","uint32_t value = 0x80000000;");document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))})()''')
 t.wait_for_timeout(400);t.mouse.click(350,220);t.wait_for_timeout(300)
 if os.getenv('INSPECT'):t.screenshot(path='/tmp/inspect.png')
 assert ev("Object.keys(JSON.parse(localStorage.DB)).filter(k=>k.startsWith('margin7:r:')).length")==3
 print('PASS isolated world: original bundle with mock API')
 c.close()
