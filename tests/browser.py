"""Run from project root. Set CHROMIUM_SHELL to a local headless shell, optionally D5_HTML and D5_CSS to lecture copies."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,re,tempfile,json,base64
D=Path('dist/YSYX-Margin')
if not any(os.getenv(k) for k in ('CURSOR741','TYPING732','TABS731','EDGES731','JOURNEY731','DOCK730','PREF729','NAV729','RACE729','PAGE728','DELETE728','HTML727','MD727','SPACE727','CARD727','GUIDE727','FLOW726','MD726','PREF726','TASK726','READ725','POP725','NAMED724','EMPTY724','DRAFT723','PREF723','AUTOFOLD722','POPUP721','KEYS72','DICT71','RICH7','MIX61','DOUBLE61','CANVAS61','CLOSED591','WRITING6','WRITEINK6','WRITEEDGE6','CAM46','RECALL','TIMELINE','OCCURRENCE','WS55','ADDON48','QUOTES','STYLES46','ERASE47')) and not os.getenv('ARCHIVE_TESTS'):
 os.environ['RICH7']='1'
if os.getenv('ADDON48'):
 import shutil,subprocess
 scratch=tempfile.TemporaryDirectory(dir='.')
 root=Path(scratch.name)
 shutil.copytree('src',root/'src')
 for f in ['manifest.json','build.mjs','package.json','tsconfig.json']:shutil.copy2(f,root/f)
 (root/'src/modules/example').mkdir()
 shutil.copy2('tests/example-card.ts.txt',root/'src/modules/example/module.ts')
 subprocess.run(['node',str(Path('node_modules/typescript/bin/tsc').resolve()),'--noEmit'],cwd=root,check=True)
 subprocess.run(['node','build.mjs'],cwd=root,check=True)
 D=root/D
url='https://ysyx.oscc.cc/docs/2407/d/5.html'
if os.getenv('D5_HTML'):
 html=re.sub(r'<script\b.*?</script>|<link[^>]*(?:modulepreload|preload)[^>]*>','',Path(os.environ['D5_HTML']).read_text(),flags=re.S)
else:
 html="""<style>main{width:min(720px,85vw);margin:auto;padding-top:320px;line-height:28px}body{height:3000px}</style><main><h1>D5 测试</h1><h2>输入输出</h2><p>对于RISC-V架构，示例通过<code>MMIO</code>连接设备。练习：查看读取和写入。</p><p>关于设备，思考如何访问时钟。</p></main>"""
if os.getenv('OCCURRENCE'):
 html=html.replace('关于设备，','关于设备的 MMIO，')
if os.getenv('DICT71'):
 html=html.replace('练习：查看读取和写入。','Significant registers peripherals buffer written sophisticated zzqxzzqxyz')
dictRequests=[]
def route(r):
 if r.request.url.startswith('https://ysyx.oscc.cc/__extension__/ecdict/'):
  file=r.request.url.split('/')[-1]
  assert re.fullmatch('[a-f0-9]{2}[.]bin',file),file
  dictRequests.append(file)
  r.fulfill(path=D/'ecdict'/file,content_type='application/octet-stream')
 elif r.request.resource_type=='document':r.fulfill(body=html,content_type='text/html; charset=utf-8')
 elif r.request.resource_type=='stylesheet' and 'style.' in r.request.url and os.getenv('D5_CSS'):r.fulfill(path=os.environ['D5_CSS'],content_type='text/css')
 else:r.fulfill(status=200,body='')
errors=[]
with sync_playwright() as p:
 c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),headless=True,executable_path=os.getenv('CHROMIUM_SHELL'),args=['--no-sandbox'],viewport={'width':1890,'height':960},accept_downloads=True,has_touch=bool(os.getenv("TOUCH52")))
 c.route('**/*',route);c.set_default_timeout(5000);c.set_default_navigation_timeout(15000)
 mainScript=(D/'margin.js').read_text().replace('mode: "closed"','mode: "open"')
 init="""(()=>{
 let receive;
 const saved=()=>JSON.parse(localStorage.getItem('DB')||'{}');
 const writes=window.writes=[];
 const listeners=new Set();window.syncDB=(...args)=>listeners.forEach(f=>f(...args));const chrome=window.mockAPI={runtime:{id:'ext',getURL:p=>location.origin+'/__extension__/'+p,onMessage:{addListener:f=>receive=f},sendMessage:m=>new Promise(resolve=>receive(structuredClone(m),{id:'ext',url:location.href},resolve))},storage:{local:{
  get:async k=>{const obj=saved();return k===null?obj:Object.fromEntries([k].flat().filter(x=>Object.hasOwn(obj,x)).map(x=>[x,obj[x]]))},
  getKeys:async()=>Object.keys(saved()),
  remove:async k=>{const data=saved(); delete data[k];localStorage.setItem('DB',JSON.stringify(data))},
  set:async data=>{writes.push(Object.keys(data));localStorage.setItem('DB',JSON.stringify({...saved(),...data}));window.syncDB?.(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{newValue:structuredClone(v)}])),'local')}
 },onChanged:{addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f)}}};
 window.addEventListener('storage',e=>{if(e.key==='DB'&&e.newValue){const old=JSON.parse(e.oldValue||'{}');const data=JSON.parse(e.newValue);window.syncDB?.(Object.fromEntries(Object.entries(data).filter(([k,v])=>JSON.stringify(old[k])!==JSON.stringify(v)).map(([k,v])=>[k,{newValue:v}])),'local')}});
 Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}});
 document.addEventListener("DOMContentLoaded",()=>{"""+(D/'worker.js').read_text()+"""
 });
 document.addEventListener('DOMContentLoaded',()=>{""" +mainScript+"});})();"
 if os.getenv('CAM46'):
  init=init.replace('let receive;',"""let receive,clickHandler,viewListener;
   const session={}
  """).replace('window.mockAPI={runtime:',"""window.mockAPI={action:{onClicked:{addListener:f=>clickHandler=f},setBadgeText:async()=>{}},
   tabs:{create:async o=>{window.lookupURL=o.url;return {id:8}},sendMessage:async(id,m)=>new Promise(ok=>viewListener(m,{id:'ext'},ok)),update:async()=>{}},
   scripting:{executeScript:async()=>[{result:window.chosenText}]},
   runtime:""").replace("{id:'ext',url:location.href}","{id:'ext',url:location.href,tab:{id:7}}").replace('storage:{local:{',"""storage:{session:{set:async o=>Object.assign(session,o),get:async()=>session,remove:async k=>delete session[k]},local:{""").replace("document.addEventListener('DOMContentLoaded',()=>{", """document.addEventListener('DOMContentLoaded',()=>{chrome.runtime.onMessage={addListener:f=>viewListener=f,removeListener:()=>viewListener=null}
   window.returnSelection=s=>{window.chosenText=s;return clickHandler({id:8,url:window.lookupURL})}})
   document.addEventListener('DOMContentLoaded',()=>{""",1)
 if os.getenv('CLOSED591'):
  init=init.replace(mainScript,(D/'margin.js').read_text())
  init='''localStorage.setItem('DB', JSON.stringify({'margin7:display:workspace:mode':'both'}))
  window.openedSearch=0
  window.addEventListener('keydown',e=>{
   if(e.key==='/'&&!e.target.matches('input,textarea')){
    window.openedSearch++
    e.preventDefault()
   }
  })
  ;'''+init
 # Card geometry tests use the explicit canvas preset. WRITING6 covers the new default.
 if any(os.getenv(k) for k in ('ADDON48','WSMEDIA55','TITLE54','SLASH591','MOVE59','WIDTH59','FOLLOW57','PAIR51','LAYOUT50','FOLD49','TEXT481','INLINE48','PAPER')):
  init="if(!localStorage.getItem('DB'))localStorage.setItem('DB',JSON.stringify({'margin7:display:space:inputMode':'canvas'}));"+init
 if os.getenv('CANVAS61') or os.getenv('BOTH61'):
  init="if(!localStorage.getItem('DB'))localStorage.setItem('DB',JSON.stringify("+json.dumps({'margin7:display:workspace:mode':'both' if os.getenv('BOTH61') else 'original','margin7:display:space:inputMode':'canvas' if os.getenv('CANVAS61') else 'write'})+"));"+init
 # The older suites exercise visible card interactions, selected explicitly.
 if not any(os.getenv(k) for k in ('CURSOR741','TYPING732','TABS731','EDGES731','JOURNEY731','PREF729','PAGE728','DELETE728','FLOW726','MD726','PREF726','TASK726','READ725','POP725')):
  init=init.replace("const saved=()=>JSON.parse(localStorage.getItem('DB')||'{}');","const saved=()=>({'margin7:display:reading:mode':'show',...JSON.parse(localStorage.getItem('DB')||'{}')});")
 def tab():
  z=c.new_page();z.add_init_script(init);z.on('pageerror',lambda e:(errors.append(e),print('ERR',e)));z.on('console',lambda m:print('CONSOLE',m.text[:140]) if m.type=='error' else None);z.on('dialog',lambda d:d.accept());z.goto(url);z.wait_for_timeout(300);return z
 t=tab()
 def q(sel,z=t):return z.locator('ysyx-margins '+sel)
 def b(label,z=t):return z.locator('ysyx-margins').get_by_text(label,exact=True).first
 def tap(label,z=t):
  if label in ('模块','隐藏','正文笔','页边笔'):
   q('.dock',z).get_by_text('更多',exact=True).click()
   q('.panel .command-list',z).get_by_text('模块与备份' if label=='模块' else label,exact=True).click()
  else:b(label,z).click()
  z.wait_for_timeout(150)
 def card(k):return q('.card[data-kind='+k+']').first
 def card_tools(node):
  more=node.locator('.card-more')
  if more.count() and more.get_attribute('aria-expanded')=='false':
   more.click();wait(80)
  return node
 def db():return t.evaluate("Object.entries(JSON.parse(localStorage.DB||'{}')).filter(([k,v])=>k.startsWith('margin7:r:')&&!v.deletedAt).map(([k,v])=>v)")
 def wait(ms=260):t.wait_for_timeout(ms)
 def setting(label):
  field=q('.display-ui select[aria-label="'+label+'"]')
  if field.count() and not field.is_visible() and q('.display-advanced:not([open])').count():
   q('.display-advanced summary').click()
  return field
 def paste(data,image=False):
  t.evaluate("""([s,i])=>{const d=new DataTransfer();if(i)d.items.add(new File([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],'shot.png',{type:'image/png'}));else d.setData('text/plain',s);document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))}""",[data,image]);wait()
 def toggle(label):
  if not q('.toggle').first.is_visible():tap('模块')
  q('input[aria-label="'+label+'"]').click();wait()
 def drag(el,dx,dy):
  r=el.bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']/2;t.mouse.move(x,y);t.mouse.down();t.mouse.move(x+dx,y+dy,steps=6);t.mouse.up();wait()
 def mark(cross):
  a.evaluate("""(n,cross)=>{let r=document.createRange();if(cross){r.setStart(n.firstChild,2);r.setEnd(n.nextElementSibling.firstChild,5)}
  else{let w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode()){let k=x.data.indexOf('MMIO');if(k!==-1){r.setStart(x,k);r.setEnd(x,k+4);break}}}
  const s=getSelection();s.removeAllRanges();s.addRange(r);n.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0}))}""",cross)
  wait(100)
 def marks():return t.evaluate("Array.from(CSS.highlights.entries()).filter(([k])=>k.startsWith('ysyx-')).flatMap(([k,h])=>[...h].map(r=>[k,r.toString()]))")
 a=t.locator('p').filter(has_text='对于RISC-V架构').first
 if os.getenv('CURSOR741'):
  from cursor_checks import cursor_checks
  cursor_checks(t,q,a,db,wait,c.new_cdp_session(t))
  assert not errors
  c.close();raise SystemExit
 if os.getenv('TYPING732'):
  from typing_checks import typing_checks
  typing_checks(t,q,a,db,wait,c.new_cdp_session(t))
  assert not errors
  c.close();raise SystemExit
 if os.getenv('CLOSED591'):
  wait(480)
  assert t.evaluate("document.querySelector('ysyx-margins').shadowRoot===null")
  t.mouse.dblclick(157,360);wait(400)
  assert t.evaluate("document.activeElement.localName")=='ysyx-margins'
  line='// /home/student/code 16/2'
  t.keyboard.type(line,delay=18);t.keyboard.press('Control+Enter');wait(550)
  assert t.evaluate('window.openedSearch')==0
  assert next(n for n in db() if n['kind']=='text')['payload']['text']==line, db()
  a.click(position={'x':6,'y':9});t.keyboard.press('/')
  assert t.evaluate('window.openedSearch')==1 and not errors,errors
  print('PASS closed shadow tree, both margins, earlier page listener, persisted text, page search')
  exit()
 print('dock',q('.dock').inner_text())
 y=a.bounding_box()['y']+10
 if os.getenv('WRITEINK6'):
  tap('留白');a.click(position={'x':26,'y':10});wait(480)
  ed=q('.write-body')
  t.keyboard.insert_text('先写正文，后加手绘。');wait(70)
  q('.write-more').click();q('.paper-pen').click();wait(350)
  canvas=q('.canvas-open')
  r=canvas.bounding_box()
  assert r['height']>=250 and q('.sheet').is_visible()
  t.mouse.move(r['x']+130,r['y']+103);t.mouse.down()
  t.mouse.move(r['x']+320,r['y']+170,steps=10);t.mouse.up();wait()
  tap('完成手绘');wait(500)
  ink=q('.ink-art').first
  assert ink.is_visible() and not canvas.count()
  assert ink.bounding_box()['y']+ink.bounding_box()['height']<ed.bounding_box()['y']
  assert '先写正文' in ed.inner_text()
  inkNote=next(n for n in db() if n['kind']=='ink')
  ed.click();t.keyboard.press('Control+End');t.keyboard.insert_text('手绘后继续写。')
  q('.paper-tail .fold-here').click();wait(340);q('.paper-toggle').click();wait(360)
  assert '手绘后继续写' in ed.inner_text()
  assert inkNote==next(n for n in db() if n['kind']=='ink')
  tap('模块');toggle('手写绘图');tap('关闭');wait()
  assert not q('.paper-pen').count() and '手绘后继续写' in ed.inner_text()
  tap('模块');toggle('手写绘图');toggle('连续书写');tap('关闭');wait()
  assert not ed.count() and ink.is_visible() and '先写正文' in q('.paper-writing').inner_text()
  tap('模块');toggle('连续书写');tap('关闭');wait()
  assert ink.is_visible() and '手绘后继续写' in ed.inner_text()
  print('PASS separate ink placement, fold, disabling and restoring ink and writing')
  assert not errors,errors
  exit()
 if os.getenv('TABS731'):
  from journey import two_tabs
  two_tabs(t,q,a,db,wait,tap,tab)
  assert not errors,errors
  exit()
 if os.getenv('EDGES731'):
  from journey import edges
  edges(t,q,a,db,wait,tap,mark)
  assert not errors,errors
  exit()
 if os.getenv('JOURNEY731'):
  from journey import run
  run(t,q,a,db,wait,tap)
  assert not errors,errors
  exit()
 if os.getenv('PREF729'):
  def show():
   q('.dock').get_by_text('更多',exact=True).click();wait(160);tap('显示设置')
  def switch(name):q('.display-tabs').get_by_text(name,exact=True).click();wait(95)
  def field(name):return q('.display-row [aria-label="'+name+'"]')
  def choose(name,value):field(name).select_option(value);wait(165)
  show()
  if os.getenv('QA_SCREEN'):q('.panel').screenshot(path='../settings729.png')
  assert q('.display-row:visible').count()==7 and not q('.display-advanced').count()
  assert field('展开留白时').input_value()=='end' and field('收起留白时').input_value()=='back'
  choose('展开留白时','read')
  switch('留白')
  assert field('展开留白时').input_value()=='read'
  assert q('.display-row:visible').count()==5 and field('新卡默认宽度').is_hidden()
  q('.display-advanced summary').click()
  choose('新卡默认宽度','half')
  choose('收起留白时','heading')
  switch('常用');assert field('收起留白时').input_value()=='heading'
  for name,prefix in [('原文标注','标注'),('英语词卡','词卡标记'),('跨页回看','释义'),('手绘','附图标记')]:
   switch(name)
   for suffix in ['颜色','样式','线宽','深浅']:
    assert field(prefix+suffix).is_visible(),(name,prefix+suffix)
   assert field(prefix+'样式').locator('option').count()==8
  switch('原文标注')
  choose('标注样式','wavy');choose('标注线宽','2')
  field('标注颜色').evaluate("e=>{e.value='#5654ac';e.dispatchEvent(new Event('change'))}");wait(215)
  choose('标注深浅','strong')
  assert q('.display-demo span').first.evaluate("e=>e.style.textDecorationStyle==='wavy' && e.style.textDecorationThickness==='2px'")
  tap('关闭')
  t.reload();wait(450)
  show()
  assert field('展开留白时').input_value()=='read' and field('收起留白时').input_value()=='heading'
  switch('留白');assert field('新卡默认宽度').is_hidden() and field('新卡默认宽度').input_value()=='half'
  switch('原文标注');assert [field('标注'+s).input_value() for s in ('颜色','样式','线宽','深浅')]==['#5654ac','wavy','2','strong']
  t.set_viewport_size({'width':390,'height':790});wait(315)
  switch('常用')
  if os.getenv('QA_SCREEN'):q('.panel').screenshot(path='../mobile729.png')
  for tabLabel in q('.display-tabs button').all_text_contents():
   switch(tabLabel)
   if q('.display-advanced').count():q('.display-advanced summary').click()
   assert q('.display-ui').evaluate("e=>e.scrollWidth<=e.clientWidth+2"),tabLabel
  print('PASS common and advanced settings, original mark options, persisted values, narrow layout')
  assert not errors,errors
  exit()
 if any(os.getenv(k) for k in ('DOCK730','NAV729','RACE729','HTML727','MD727','SPACE727','CARD727','GUIDE727')):
  import zipfile
  kb=t.keyboard
  rows=[['功能','屏幕输出','文件输出'],['功能开关','CONFIG_SCREEN','CONFIG_FILE'],['输出条件','show_title','save_title'],['过滤依据','例如屏幕宽度','例如剩余空间'],['输出函数','show_line()','save_line()']]
  table='<table><thead><tr>'+''.join('<th>'+cell+'</th>' for cell in rows[0])+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+s+'</td>' for s in row)+'</tr>' for row in rows[1:])+'</tbody></table>'
  article="""<h3>五、如何选择输出方式？</h3>
  <div><pre><div><button>复制</button>语言 C</div><div><code class="language-c"><span>#ifdef CONFIG_SCREEN</span>
  if (show_title) {
    printf("%s\\n", text);
  }
#endif</code></div></pre></div>
  <p>选择输出设备时可以参考<strong>这个思路</strong>。</p>"""+table+"""<p>这里要区分两个概念。</p>
  <ul><li><code>#ifdef</code> 决定这段代码是否参与编译。</li><li><code>if</code> 决定程序运行时，这一行是否需要显示。</li></ul>
  <blockquote>对照 <a href="https://ysyx.oscc.cc/docs/2407/d/5.html">讲义</a> 看 <em>访存</em> 的条件。</blockquote>"""
  md='| '+' | '.join(rows[0])+' |\n| :--- | :---: | ---: |\n'+'\n'.join('| '+' | '.join(row)+' |' for row in rows[1:])
  def put(target,text='',html=''):
   target.evaluate("""(e,[text,html])=>{const clip=new DataTransfer();
    if(text)clip.setData('text/plain',text)
    if(html)clip.setData('text/html',html)
    e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))}""",[text,html])
   wait(520)
  def checkTable(ed):
   assert ed.locator('table').count()==1,ed.inner_html()[:760]
   cells=ed.locator('tr').evaluate_all('ns=>ns.map(n=>Array.from(n.cells,x=>x.innerText.trim()))')
   assert cells==rows,cells
   assert ed.locator('th').count()==3
  def outside():t.mouse.click(40,150);wait(650)
  if os.getenv('CARD727'):
   t.mouse.move(1520,355);put(t.locator('body'),'CONFIG_FILE',article)
   assert q('.card .write-body').count(),str(db())[:530]
   checkTable(q('.card .write-body'))
   print('PASS rich paste into free margin starts a structured note')
   assert not errors,errors
   exit()
  tap('留白');a.click(position={'x':20,'y':12});wait(410)
  paper=q('.paper').first
  ed=paper.locator('.write-body')
  def saved():return next(n for n in db() if n['kind']=='space')
  def content():return saved()['payload']['doc']['content']
  def reset():
   ed.focus();kb.press('Control+End');kb.press('Control+a');kb.press('Backspace');wait(180)
  if os.getenv('DOCK730'):
   from dock import run
   run(t,q,paper,ed,put,wait,saved)
   assert not errors,errors
   exit()
  if os.getenv('NAV729') or os.getenv('RACE729'):
   def isfocused():
    return ed.count()>0 and ed.evaluate('e=>e===e.getRootNode().activeElement')
   def position():
    return round(paper.bounding_box()['y'],2)
   def folded():return paper.evaluate("e=>e.classList.contains('paper-folded')")
   def origin(y=245):
    t.evaluate('(by)=>window.scrollBy({top:by,behavior:"instant"})',position()-y)
    wait(150)
    assert abs(position()-y)<2,(position(),y)
    return position()
   def openbar(part='center'):
    bar=paper.locator('.paper-bar');r=bar.bounding_box()
    if part=='center':t.mouse.click(r['x']+r['width']*.5,r['y']+r['height']*.5)
    elif part=='keyboard':paper.locator('.paper-toggle').focus();kb.press('Enter')
    else:paper.locator(part).click()
   def caret():
    return ed.evaluate("""ed=>{
     const sel=ed.getRootNode().getSelection()
     if(!sel?.rangeCount||!sel.isCollapsed||!ed.contains(sel.anchorNode))return {visible:false}
     const r=sel.getRangeAt(0),last=ed.lastElementChild,rect=r.getClientRects()[0]||last.getBoundingClientRect()
     return {last:last.contains(sel.anchorNode), offset:sel.anchorOffset, y:rect.top, visible:rect.top>60&&rect.bottom<innerHeight-55}
    }""")
   def checkresume():
    assert isfocused(),('not focused',position(),t.evaluate('scrollY'))
    pos=caret()
    assert pos['visible'] and pos['last'],pos
   def returned(y):
    wait(570)
    assert folded() and saved()['layout']['collapsed'] and abs(position()-y)<2,(y,position(),folded())
   def pref(label,value):
    q('.dock').get_by_text('更多',exact=True).click();wait(150);tap('显示设置')
    q('.display-tabs').get_by_text('留白',exact=True).click()
    setting(label).select_option(value);wait(180);tap('关闭')
   body='\n'.join('第 '+str(i)+' 行：测试记录' for i in range(135))+'\n最后一行'
   put(ed,body);wait(480)
   paper.locator('.paper-tail .fold-here').click();wait(450)
   assert folded()
   y=origin()
   openbar();wait(380)
   checkresume()
   kb.insert_text('，继续输入');t.mouse.click(42,175)
   returned(y)
   assert saved()['payload']['text'].endswith('最后一行，继续输入')
   print('PASS single click on center, no extra focus or End key, immediate save and exact viewport return')
   if os.getenv('RACE729'):
    t.evaluate("""()=>{const store=mockAPI.storage.local;window.realSet=store.set;store.set=async d=>{await new Promise(r=>setTimeout(r,300));return window.realSet(d)}}""")
    openbar();wait(50);t.mouse.click(42,175);wait(1150)
    assert folded() and not isfocused() and abs(position()-y)<2,(folded(),position())
    t.evaluate('()=>{mockAPI.storage.local.set=window.realSet}')
    openbar();wait(450);checkresume()
    t.evaluate("""()=>{mockAPI.storage.local.set=async()=>{throw Error('模拟写入失败')}}""")
    kb.insert_text('，重试保留');outside()
    assert not folded() and '重试保留' in ed.inner_text()
    leaving="()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))"
    assert t.evaluate(leaving),'failed write lost its navigation warning'
    wait(170)
    t.evaluate('()=>{mockAPI.storage.local.set=window.realSet}')
    t.mouse.click(42,175);returned(y)
    assert saved()['payload']['text'].endswith('，重试保留')
    assert not t.evaluate(leaving),'warning remained after successful retry'
    print('PASS click during delayed opening, failed save keeps text, retry returns to the correct line')
    exit()
   stable=content()
   for part,closer in [('.paper-toggle','.paper-tail .fold-here'),('.paper-title','.paper-follow .fold-here'),('keyboard','.paper-toggle')]:
    y=origin(180)
    openbar(part);wait(440);checkresume()
    q(closer).click();returned(y)
    assert content()==stable
   print('PASS toggle, title, keyboard, footer, floating toolbar, no extra lines on re-open')
   pref('展开留白时','read')
   y=origin(250)
   openbar();wait(380)
   assert not isfocused() and abs(position()-y)<2,(position(),y)
   t.mouse.click(44,172);returned(y)
   pref('展开留白时','end');pref('点回讲义时','keep')
   openbar();wait(405);checkresume();outside()
   assert not folded()
   q('.paper-follow .fold-here').click();returned(y)
   print('PASS inspect without taking focus, keep open and manual return')
   pref('点回讲义时','fold')
   openbar();wait(410);checkresume()
   kb.press('Enter');put(ed,'```c\nint a = 1;\n```')
   assert ed.locator('.write-code').count()
   t.mouse.click(44,172);returned(y)
   openbar();wait(490);checkresume()
   kb.insert_text('代码下方')
   assert ed.locator('p').last.inner_text()=='代码下方'
   ed.evaluate("""async e=>{
    const canvas=document.createElement('canvas');canvas.width=520;canvas.height=810
    const clip=new DataTransfer()
    clip.items.add(new File([await new Promise(resolve=>canvas.toBlob(resolve))],'lw.png',{type:'image/png'}))
    e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))
   }""");wait(720)
   assert ed.locator('.write-image img').count()
   t.mouse.click(44,172);returned(y)
   for manual in [True,False]:
    # Delay decoding the final screenshot until the reader has scrolled up.
    t.evaluate("""()=>{
     const prototype=HTMLImageElement.prototype, src=Object.getOwnPropertyDescriptor(prototype,'src')
     const pending=[]
     Object.defineProperty(prototype,'src',{...src,set(value){pending.push(()=>src.set.call(this,value))}})
     window.releaseImage=()=>{Object.defineProperty(prototype,'src',src);pending.forEach(f=>f());return pending.length}
    }""")
    openbar();wait(400);checkresume()
    if manual:t.mouse.wheel(0,-690);wait(295)
    reading=t.evaluate('scrollY')
    assert t.evaluate('releaseImage()')>0
    wait(600)
    if manual:
     assert abs(t.evaluate('scrollY')-reading)<4,(reading,t.evaluate('scrollY'))
    else:
     assert t.evaluate('scrollY')>reading+450
     checkresume()
    t.mouse.click(44,172);returned(y)
   print('PASS late image decode respects manual scrolling')
   openbar();wait(575);checkresume()
   kb.insert_text('图片下方');t.mouse.click(44,172);returned(y)
   assert saved()['payload']['text'].endswith('图片下方')
   pref('收起留白时','heading')
   openbar();wait(415);checkresume()
   t.mouse.click(44,172);wait(590)
   assert folded() and 0<=position()<850 and abs(position()-y)>2,(position(),y)
   print('PASS continue below code and image, optional return to heading')
   assert not errors,errors
   exit()
  if os.getenv('SPACE727'):
   def folded():return paper.evaluate("e=>e.classList.contains('paper-folded')")
   def toggle():paper.locator('.paper-toggle').click();wait(420)
   def middle():
    bar=paper.locator('.paper-bar');r=bar.bounding_box()
    t.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2);wait(460)
    assert not folded() and ed.is_visible()
   kb.insert_text('新写的留白');outside();assert not folded()
   toggle();assert folded()
   middle();assert paper.locator('.paper-pin').is_visible()
   ed.focus();kb.press('Control+End');kb.insert_text('，点外面自动保存')
   outside();assert folded() and '自动保存' in saved()['payload']['text']
   toggle();assert not folded()
   paper.locator('.write-more').click();wait(300)
   assert not folded()
   t.mouse.wheel(0,120);wait(230);assert not folded()
   outside();assert folded()
   print('PASS paper center and expand, toolbar, scroll, click-away save before folding')
   middle();paper.locator('.paper-pin').click();outside();assert not folded()
   toggle();middle()
   t.evaluate("""()=>{const store=window.mockAPI.storage.local;window.realSet=store.set;store.set=async updates=>{throw Error('模拟写入失败')}}""")
   ed.focus();kb.press('Control+End');kb.insert_text('，重试成功')
   outside();assert not folded() and '重试成功' in ed.inner_text()
   t.evaluate('()=>{window.mockAPI.storage.local.set=window.realSet}')
   outside();assert folded() and '重试成功' in saved()['payload']['text']
   print('PASS pin, failed save stays open, retry retains edits')
   middle()
   t.evaluate("""()=>{const s=window.mockAPI.storage.local;s.set=async patch=>{await new Promise(res=>setTimeout(res,430));await window.realSet(patch)}}""")
   ed.focus();kb.press('Control+End');kb.insert_text('，慢速')
   t.mouse.click(40,150);wait(65);ed.click();wait(880)
   assert not folded()
   t.evaluate('()=>{window.mockAPI.storage.local.set=window.realSet}')
   outside();assert folded()
   q('.dock').get_by_text('更多',exact=True).click();wait(135);tap('显示设置')
   q('.display-tabs').get_by_text('留白',exact=True).click()
   q('.display-ui select[aria-label="点回讲义时"]').select_option('keep');wait(180)
   tap('关闭');middle();outside()
   assert not folded() and not paper.locator('.paper-pin').is_visible()
   print('PASS re-entry during delayed save, manual keep-open preference')
  if os.getenv('GUIDE727'):
   q('.dock').get_by_text('更多',exact=True).click();wait(120)
   tap('Markdown 语法');wait(230)
   book=q('.md-book');assert book.locator('article').count()==48
   book.locator('input').fill('三列对照表');wait(210)
   assert book.locator('article:visible').count()==1
   if os.getenv('QA_SCREEN'):q('.panel').screenshot(path='../handbook727.png')
   book.locator('article:visible .md-copy').click();wait(130)
   text=t.evaluate('window.copied');assert 'CONFIG_FILE' in text
   tap('关闭');ed.focus();put(ed,text);checkTable(ed)
   q('.dock').get_by_text('更多',exact=True).click();wait(130);tap('显示设置')
   q('.display-tabs').get_by_text('Markdown 快捷键',exact=True).click()
   q('.md-more-help summary').click();wait(210)
   assert book.locator('article').count()==48
   print('PASS guide, search, copy working example, settings shortcut')
  if os.getenv('HTML727'):
   put(ed,'# 错误的降级文本\n\n功能 屏幕输出 CONFIG_SCREEN',article)
   checkTable(ed)
   for selector in ['h3','strong','.write-code','blockquote a','blockquote em','ul li code']:
    assert ed.locator(selector).count(),(selector,ed.inner_html()[:470])
   assert ed.locator('.write-code select').input_value()=='c'
   assert '  if (show_title)' in ed.locator('pre code').inner_text() and '复制' not in ed.locator('pre code').inner_text()
   assert any(n['type']=='table' for n in content())
   if os.getenv('QA_SCREEN'):paper.screenshot(path='../table727.png')
   print('PASS rendered table wins over flat text, mixed headings, C, inline code, list, link, emphasis')
   ed.locator('td').last.click();kb.press('End');kb.insert_text(' 追加');wait(530)
   assert ed.locator('td').last.inner_text().endswith('追加')
   kb.press('Control+z');wait(540);checkTable(ed)
   ed.locator('td').first.click();kb.press('Tab')
   paper.locator('.write-table').select_option('addRowAfter');wait(230)
   assert ed.locator('tr').count()==6
   kb.press('Control+z');wait(260);checkTable(ed)
   t.reload();wait(640);checkTable(ed)
   t.set_viewport_size({'width':384,'height':760});wait(520)
   assert ed.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
   assert ed.locator('.tableWrapper').evaluate('e=>e.scrollWidth>=e.clientWidth')
   t.set_viewport_size({'width':1300,'height':890});wait(380)
   with t.expect_download(timeout=8000) as pkg:kb.press('Alt+Shift+e')
   with zipfile.ZipFile(pkg.value.path()) as z:
    page=z.read('index.html').decode()
    data=z.read(next(n for n in z.namelist() if n.endswith('.md'))).decode()
    assert '<table' in page and '<td' in page and 'CONFIG_FILE' in page
    assert 'CONFIG_FILE' in data.replace(chr(92),'') and '|' in data and '[讲义]' in data,data[:480]
   print('PASS table editing, undo, persistence, narrow viewport, export HTML and Markdown')
   ed.focus();kb.press('Control+End');kb.press('Control+a');kb.press('Control+c');wait(140)
   kb.press('Backspace');wait(140);kb.press('Control+v');wait(540);checkTable(ed)
   print('PASS native Ctrl+C Ctrl+V roundtrip with table')
   def copyFromPage(html):
    ed.evaluate("e=>e.blur()")
    t.evaluate("""html=>{
      const block=document.createElement('div');block.id='sample-copy';block.innerHTML=html;document.body.appendChild(block)
      const range=new Range();range.selectNodeContents(block);const selection=getSelection();selection.removeAllRanges();selection.addRange(range)
    }""",html)
    kb.press('Control+c');wait(125)
    t.evaluate("document.querySelector('#sample-copy').remove()");wait(80)
   reset();copyFromPage(article);ed.focus();kb.press('Control+v');wait(560)
   checkTable(ed)
   assert ed.locator('h3').count() and ed.locator('pre code').count()
   reset();copyFromPage('<p>## literal **test**</p>');ed.focus();kb.press('Control+Shift+v');wait(480)
   assert '## literal **test**' in ed.inner_text() and not ed.locator('strong,h2').count(),ed.inner_html()[:300]
   print('PASS native Chromium web selection Ctrl+C, Ctrl+V and plain Ctrl+Shift+V')
  if os.getenv('MD727'):
   put(ed,md);checkTable(ed)
   assert ed.locator('th').nth(1).evaluate('e=>e.style.textAlign')=='center'
   reset();put(ed,'\n'.join('\t'.join(row) for row in rows));checkTable(ed)
   reset();put(ed,'## 地址条件\n\n'+md+'\n\n**对照** [原文](https://ysyx.oscc.cc/)\n\n···c\nint a = 3;\n···')
   checkTable(ed)
   for k in ('h2','strong','a','.write-code'):assert ed.locator(k).count(),k
   print('PASS GFM pipes, alignment, TSV, mixed markup and linked prose')
   reset();kb.press('Control+Shift+k');put(ed,'a < b\n\tfoo();',table)
   assert not ed.locator('table').count() and 'a < b' in ed.locator('pre code').inner_text()
   reset();ed.evaluate("e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'V',code:'KeyV',shiftKey:true,ctrlKey:true,bubbles:true,cancelable:true}))");put(ed,'## literal\n\n**plain**',article)
   assert not ed.locator('h2,strong,table').count() and '## literal' in ed.inner_text(),ed.inner_html()[:500]
   print('PASS literal code and plain paste do not convert')
   reset();paper.locator('.write-table').select_option('insertTable');wait(320)
   assert ed.locator('tr').count()==3 and ed.locator('th').count()==3
   print('PASS insert editable table from toolbar')
   reset();ed.evaluate("""(e,html)=>{const clip=new DataTransfer();clip.setData('text/html',html)
    clip.items.add(new File(['image fallback'],'fallback.png',{type:'image/png'}))
    e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))}""",table)
   wait(550);checkTable(ed);assert not ed.locator('.write-image').count()
   print('PASS editable table preferred to clipboard screenshot fallback')
  assert not errors,errors
  exit()
 if any(os.getenv(k) for k in ('FLOW726','MD726','PREF726','TASK726')):
  import zipfile
  kb=t.keyboard
  def prefs(**values):
   q('.dock').get_by_text('更多',exact=True).click();wait(130)
   tap('显示设置');q('.display-tabs').get_by_text('Markdown 快捷键',exact=True).click()
   for label,v in values.items():
    setting(label).select_option(v);wait(105)
   if os.getenv('QA_SCREEN'):q('.panel').screenshot(path='../guide726.png')
   tap('关闭')
  tap('留白');a.click(position={'x':20,'y':12});wait(390)
  paper=q('.paper')
  ed=paper.locator('.write-body')
  def saved():return next(n for n in db() if n['kind']=='space')
  def content():return saved()['payload']['doc']['content']
  def reset():
   ed.focus();kb.press('Control+a');kb.press('Backspace');wait(130)
  def pastePlain(txt):
   ed.evaluate("""(e,v)=>{const clip=new DataTransfer();clip.setData('text/plain',v)
     e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))}""",txt)
   wait(340)
  def layout(el):
   return el.evaluate("""e=>{const r=new Range();r.selectNodeContents(e);const b=r.getClientRects()[0];
    return [b.x,b.y,b.right,b.bottom]}""")
  def top():return ed.evaluate('e=>e.firstElementChild.tagName')
  def which():return ed.evaluate("e=>e.innerHTML.slice(0,1500)")
  if os.getenv('FLOW726'):
   ed.evaluate("""async e=>{
    const canvas=document.createElement('canvas')
    canvas.width=480;canvas.height=1180
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#f7fafc';ctx.fillRect(0,0,480,1180)
    for(const [i,title] of ['入口','main()','open_file()','read_line()','parse_line()','show_text()'].entries()){
     const y=i*194+26
     ctx.fillStyle=i===3?'#fce6a6':'#dfedf9';ctx.beginPath();ctx.roundRect(16,y,448,116,22);ctx.fill()
     ctx.fillStyle='#174678';ctx.font='bold 38px sans-serif';ctx.textAlign='center';ctx.fillText(title,240,y+72)
     if(i<5)ctx.fillText('↓',240,y+160)
    }
    const clip=new DataTransfer()
    clip.items.add(new File([await new Promise(resolve=>canvas.toBlob(resolve))],'lw.png',{type:'image/png'}))
    e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))
   }""");wait(670)
   pic=ed.locator('.write-image img')
   tools=ed.locator('.write-image-tools')
   mode=tools.locator('select')
   def change(v):mode.select_option(v);wait(320)
   def picButton(label):tools.get_by_text(label,exact=True).click();wait(380)
   def box():return pic.bounding_box()
   def align():return ed.locator('figure').evaluate('e=>getComputedStyle(e).float')
   assets=saved()['assetIds']
   picButton('25%')
   assert align()=='left' and mode.input_value()=='left'
   # The first keystroke goes beside the diagram without another click.
   kb.press('Control+Alt+4');kb.insert_text('LW 是哪种指令？');kb.press('Enter')
   kb.insert_text('先计算地址，再从这个地址读取 4 个字节。');kb.press('Enter')
   kb.type('1. ');kb.insert_text('阅读指令手册。');kb.press('Enter');kb.insert_text('再查一下相关的缩写。');kb.press('Enter');kb.press('Enter')
   wait(510)
   heading=ed.locator('h4')
   assert heading.count() and ed.locator('ol li').count()==2,which()
   def rightOf():
    r=box();h=layout(heading);return h[0]>=r['x']+r['width'] and abs(h[1]-r['y'])<35
   assert rightOf(),(box(),layout(heading))
   kb.press('Alt+Enter');kb.insert_text('图后继续解释。');wait(580)
   assert ed.locator('p[data-below-picture]').count()==1,which()
   after=ed.get_by_text('图后继续解释。',exact=True)
   assert layout(after)[1]>=box()['y']+box()['height'],(layout(after),box())
   if os.getenv('QA_SCREEN'):paper.screenshot(path='../flow726.png')
   assert saved()['assetIds']==assets
   print('PASS 25%, immediate heading and list beside picture, Alt+Enter below, attachment reused')
   change('right')
   assert align()=='right' and layout(heading)[2]<=box()['x']
   assert layout(after)[1]>=box()['y']+box()['height']
   change('block')
   assert align()=='none' and layout(heading)[1]>=box()['y']+box()['height']
   change('left');wait(500)
   assert rightOf()
   q('.paper-tail .fold-here').click();wait();q('.paper-toggle').click();wait(350)
   assert rightOf()
   t.reload();wait(570)
   assert rightOf() and saved()['assetIds']==assets
   t.set_viewport_size({'width':350,'height':760});wait(420)
   assert align()=='none' and ed.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
   t.set_viewport_size({'width':1250,'height':890});wait(360)
   assert rightOf()
   with t.expect_download(timeout=8000) as pkg:kb.press('Alt+Shift+e')
   with zipfile.ZipFile(pkg.value.path()) as z:
    article=z.read('index.html').decode()
    assert 'data-picture-side="left"' in article and 'data-below-picture="true"' in article and '<h4>' in article
    assert '#### LW' in z.read(next(n for n in z.namelist() if n.endswith('.md'))).decode()
   print('PASS left, right, stacked, fold, reload, narrow fallback, HTML and Markdown')
   picButton('图下写');kb.press('Control+Alt+3');wait(170)
   assert layout(ed.locator('h3'))[1]>=box()['y']+box()['height'],which()
   kb.press('Control+Alt+0');kb.press('Home');kb.type('### ');wait(190)
   assert layout(ed.locator('h3'))[1]>=box()['y']+box()['height'],which()
   change('right');wait(480)
   assert layout(ed.locator('h3'))[1]>=box()['y']+box()['height']
   assert saved()['assetIds']==assets
   print('PASS clear retained on keyboard and Markdown heading changes')
  elif os.getenv('MD726'):
   kb.insert_text('read_line()')
   sizes=[]
   for n in range(1,7):
    kb.press('Control+'+str(n));wait(60)
    assert top()=='H'+str(n),which()
    sizes.append(ed.evaluate('e=>parseFloat(getComputedStyle(e.firstElementChild).fontSize)'))
   assert all(x>y for x,y in zip(sizes,sizes[1:])),sizes
   kb.press('Control+0');assert top()=='P'
   kb.press('Control+Alt+4');assert top()=='H4'
   kb.press('Control+Alt+0');assert top()=='P'
   sel=paper.locator('.write-heading').first
   sel.select_option('6');wait(110);assert top()=='H6'
   sel.select_option('0');wait(110);assert top()=='P'
   print('PASS heading levels, distinct font sizes, normal paragraph, Ctrl Alt fallback and menu',sizes)
   reset();kb.type('#### ');kb.insert_text('访存链路');kb.press('Enter')
   kb.type('**bold** *italic* ~~gone~~ ==mark== `code`');kb.press('Enter')
   for tag in ('h4','strong','em','s','mark','code'):
    assert ed.locator(tag).count(),(tag,which())
   kb.type('> ');kb.insert_text('引用');kb.press('Enter');kb.press('Enter')
   kb.type('- ');kb.insert_text('第一项');kb.press('Enter');kb.press('Enter')
   kb.type('---');wait(210)
   for tag in ('ul','blockquote','hr'):assert ed.locator(tag).count(),(tag,which())
   print('PASS live Markdown input rules: heading, marks, inline code, quote, list, divider')
   reset();kb.press('Control+Shift+k');kb.type('int x = 3;')
   kb.press('Control+4');assert ed.locator('.write-code').count() and not ed.locator('h4').count()
   kb.press('Control+Enter');kb.press('Control+Shift+q');kb.insert_text('另一段引用');wait(530)
   assert ed.locator('blockquote').count() and 'int x' in saved()['payload']['text'],which()
   print('PASS Typora keys for code and quote, heading shortcut does not convert code')
  elif os.getenv('TASK726'):
   kb.type('[ ] ');kb.insert_text('先查地址');wait(290)
   check=ed.locator('input[type=checkbox]').first
   assert check.is_visible(),which()
   check.click();wait(580)
   assert check.is_checked() and content()[0]['content'][0]['attrs']['checked']==True
   t.reload();wait(610);assert check.is_checked()
   reset();pastePlain('## 调试计划\n\n- [ ] 检查地址\n- [x] 记录长度\n\n> **下一步**\n\n1. 看输出\n2. 对照原文');wait(420)
   assert ed.locator('h2').count() and ed.locator('ol li').count()==2 and ed.locator('blockquote strong').count(),which()
   assert ed.locator('input[type=checkbox]').count()==2 and ed.locator('input[type=checkbox]').last.is_checked(),which()
   with t.expect_download(timeout=8000) as pkg:kb.press('Alt+Shift+e')
   with zipfile.ZipFile(pkg.value.path()) as z:
    data=z.read(next(n for n in z.namelist() if n.endswith('.md'))).decode()
    assert '[x]' in data and '[ ]' in data and '## 调试计划' in data,data[:450]
   print('PASS live task input, checkbox editing, save/reload, mixed Markdown paste, task export')
  else:
   prefs(**{'标题快捷键':'off','格式与列表快捷键':'off','输入时自动排版':'off','粘贴 Markdown':'off'})
   ed.click();kb.press('Control+4');kb.press('Control+Alt+4');kb.press('Control+Shift+k')
   kb.type('#### **raw**');kb.press('Enter');kb.insert_text('···c');kb.press('Enter')
   kb.type('[ ] ');wait()
   assert top()=='P' and not ed.locator('h4,strong,.write-code,li').count(),which()
   assert '#### **raw**' in ed.inner_text()
   pastePlain('## title\n\n- hi\n\n**bold**');wait(500)
   assert not ed.locator('h2,strong,li').count(),which()
   t.reload();wait(530);reset();kb.type('# ');kb.press('Control+Alt+1')
   assert top()=='P',which()
   prefs(**{'标题快捷键':'alt','输入时自动排版':'on','加粗、斜体、高亮等行内格式':'off','输入代码围栏':'off'})
   reset();kb.type('## ');kb.type('**raw**');assert top()=='H2' and not ed.locator('strong').count(),which()
   kb.press('Control+1');assert top()=='H2'
   kb.press('Control+Alt+1');assert top()=='H1'
   kb.press('Enter');kb.type('···c');kb.press('Enter')
   assert not ed.locator('.write-code').count(),which()
   q('.dock').get_by_text('更多',exact=True).click();wait(130);tap('显示设置');q('.display-tabs').get_by_text('Markdown 快捷键',exact=True).click()
   tap('恢复本组默认');tap('关闭');reset()
   kb.type('#### **on**');kb.press('Enter');kb.insert_text('···c');kb.press('Enter')
   assert ed.locator('h4 strong').count() and ed.locator('.write-code').count(),which()
   print('PASS disable typing/paste/keys, persistence, individual rules, Alt-only, reset without reload')
   reset();prefs(**{'标题快捷键':'alt','Markdown 总开关':'off'})
   ed.focus();kb.type('### **test**');kb.press('Control+Alt+2');kb.press('Control+Shift+k');kb.press('Enter')
   pastePlain('## text');wait(240)
   assert not ed.locator('h2,h3,strong,.write-code').count(),which()
   paper.locator('.write-heading').first.select_option('5');assert ed.locator('h5').count(),which()
   t.reload();wait(660);reset();kb.type('### ');assert top()=='P',which()
   prefs(**{'Markdown 总开关':'on'});reset();kb.type('### ');assert top()=='H3'
   kb.press('Control+1');assert top()=='H3'
   kb.press('Control+Alt+1');assert top()=='H1'
   print('PASS master off, toolbar access, reload and restore of previous choices')
  assert not errors,errors
  exit()
 if any(os.getenv(k) for k in ('READ725','POP725','PAGE728','DELETE728')):
  kb=t.keyboard
  def outside():t.mouse.click(36,220);wait(440)
  def settings(title='阅读布局'):
   tap('更多');tap('显示设置');q('.display-tabs').get_by_text(title,exact=True).click()
  def pref(label,value):
   setting(label).select_option(value);wait(195)
  def markPoint(kind='term',wanted=''):
   return t.evaluate("""([kind,wanted])=>{let h=CSS.highlights.get('margin-recall-'+kind)
    for(let x of h||[]){if(!wanted||x.toString()===wanted){const r=x.getClientRects()[0];return [r.left+4,r.top+6]}}return null}""",[kind,wanted])
  def hit(kind='term',wanted='',hover=False):
   pt=markPoint(kind,wanted)
   assert pt,(kind,wanted,t.evaluate("Array.from(CSS.highlights.keys())"))
   (t.mouse.move if hover else t.mouse.click)(*pt);wait(570 if hover else 220)
   assert q('.recall-pop').is_visible()
  def reload():t.reload();wait(680)
  def resize(w,h=960):t.set_viewport_size({'width':w,'height':h});wait(380)
  def dims(n):return [round(n.bounding_box()[k]) for k in ('width','height')]
  def inside(n):
   r=n.bounding_box()
   assert r['x']>=0 and r['y']>=0 and r['x']+r['width']<=t.viewport_size['width'] and r['y']+r['height']<=t.viewport_size['height'],r
  pop=q('.recall-pop')
  if os.getenv('PAGE728') or os.getenv('DELETE728'):
   one=card('text')
   def note(body='',title=''):
    t.mouse.dblclick(157,360);wait(380)
    note=q('.card[data-kind=text]:visible').last
    assert note.locator('.write-body').evaluate('e=>e===e.getRootNode().activeElement')
    if body:kb.insert_text(body)
    if title:
     note.locator('.write-title').click();wait(175)
     q('.title-input .write-line-body').fill(title);kb.press('Enter');wait(310)
    outside()
   def openIndex(query):
    tap('索引')
    q('.panel select').first.select_option(label='独立笔记');wait(145)
    q('.panel input[type=search]').fill(query)
    q('.panel .name').first.click();wait(390)
    assert q('.card[data-kind=text]:visible .write-body').count()==1
   def remove(id):
    target=pop.locator('.recall-trash[data-record="'+id+'"]')
    assert target.is_visible()
    target.click();wait(390)
    assert q('.toast .notice-action').inner_text()=='撤销删除'
    assert all(n['id']!=id for n in db())
   if os.getenv('PAGE728'):
    note('');assert not db() and not one.count()
    note('查看读取和写入')
    n=db()[0]
    assert n['anchor']==dict(type='page',head='',title='',q='') and not n['extensions'].get('relatedIds'),n
    assert not one.is_visible() and not markPoint('local') and not markPoint('term')
    reload()
    assert not markPoint('local') and not markPoint('term')
    openIndex('查看读取')
    title=one.locator('.write-title')
    title.click();wait(180);q('.title-input .write-line-body').fill('时钟');kb.press('Enter');wait(350)
    outside()
    assert markPoint('term','时钟') and not markPoint('local') and not markPoint('term','查看读取和写入')
    # Replace the closest block. No quote or block lookup is needed to open the note.
    html=html.replace('D5 测试','新版讲义').replace('输入输出','不同的章节')
    reload();assert db()[0]['anchor']==n['anchor'] and not markPoint('local')
    hit('term','时钟');assert '查看读取和写入' in pop.inner_text()
    tap('打开笔记');wait(350)
    assert one.is_visible() and abs(one.bounding_box()['y']-360)<5,one.bounding_box()
    assert not q('.links path').count()
    title.click();wait(180);q('.title-input .write-line-body').fill('');kb.press('Enter');wait(350);outside()
    assert not markPoint('local') and not markPoint('term')
    print('PASS default double-click, no quote or fallback, delayed title, changed article, clear title, index')
    note('','MMIO')
    assert len(db())==2 and db()[1]['payload']['title']=='MMIO' and markPoint('term','MMIO')
    resize(820);reload();openIndex('MMIO')
    assert q('.reading-overlay:visible').count() and not t.locator('ysyx-space').count()
    outside();resize(1890)
    settings();pref('页边卡片默认','show');tap('关闭')
    assert q('.card[data-kind=text]:visible').count()==2
    before=one.bounding_box()
    assert q('.card[data-kind=text]').last.bounding_box()['y']>=before['y']+before['height']
    one.hover();drag(one.locator('.grip'),25,85)
    after=one.bounding_box()
    assert abs(after['y']-before['y']-85)<5,(before,after)
    reload();assert abs(one.bounding_box()['y']-after['y'])<5
    assert all(x['anchor']==n['anchor'] for x in db())
    print('PASS title alone, narrow reopen, drag and reload keep page coordinates independent')
   else:
    note('第一份内容','时钟');note('第二份内容','时钟')
    first,second=[n['id'] for n in db()]
    assert not markPoint('local')
    t.goto('https://ysyx.oscc.cc/docs/2407/d/new.html');wait(600)
    hit('term','时钟')
    assert pop.locator('.recall-trash').count()==2 and not one.count()
    remove(first)
    assert '第二份内容' in pop.inner_text() and '第一份内容' not in pop.inner_text()
    tap('撤销删除');assert len(db())==2 and markPoint('term','时钟')
    hit('term','时钟');remove(second)
    reload()
    assert len(db())==1 and db()[0]['id']==first
    tap('索引');q('.panel select').first.select_option(label='回收站');wait(120)
    tap('恢复');tap('关闭');wait(350)
    assert len(db())==2
    print('PASS cross-chapter preview delete by ID, same-name survivor, undo, recycle bin and reload')
    t.goto(url);wait(520)
    settings('连续书写');pref('双击页边空白处','block');tap('关闭')
    note('格式化字符串');old=db()[-1]
    assert old['anchor']['type']=='block'
    hit('local');assert '本段笔记' in pop.inner_text() and '格式化字符串' in pop.inner_text()
    assert not q('.card:visible').count()
    if os.getenv('QA_SCREEN'):pop.screenshot(path='../local728.png')
    remove(old['id'])
    assert not markPoint('local') and not q('.card:visible').count() and markPoint('term','时钟')
    tap('撤销删除');wait(290);hit('local');tap('打开笔记');wait(380)
    target=q('.card:visible').first;target.hover()
    card_tools(target).locator('.tools').get_by_text('设置',exact=True).click();wait(180)
    tap('取消段落关联');outside();reload()
    detached=next(n for n in db() if n['id']==old['id'])
    assert detached['anchor']['type']=='page' and detached['payload']==old['payload']
    assert not markPoint('local')
    print('PASS local popover direct delete, undo, legacy opt-in, detach existing note without content loss')
   assert not errors,errors
   exit()
  if os.getenv('POP725'):
   panel=q('.panel')
   def write():
    mark(False);tap('记释义');wait(360);assert panel.is_visible()
   write()
   assert panel.bounding_box()['x'] < 1100 and q('.recall-position').inner_text()=='固定到底部'
   initial=dims(panel)
   kb.insert_text('访存跟踪 · 第一次理解')
   grip=panel.locator('.recall-size')
   drag(grip,91,56)
   wanted=dims(panel)
   assert wanted==[initial[0]+91,initial[1]+56],(initial,wanted)
   assert q('.recall-input .write-body').is_visible()
   assert not t.evaluate('''()=>{let a=document.querySelector('p code').getBoundingClientRect(),b=document.querySelector('ysyx-margins').shadowRoot.querySelector('.panel').getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top}''')
   if os.getenv('QA_SCREEN'):t.screenshot(path='../follow725.png')
   outside()
   assert len(db())==1 and '访存跟踪' in db()[0]['payload']['text']
   reload();hit('term','MMIO',True)
   base=dims(pop);drag(pop.locator('.recall-size'),114,78)
   size=dims(pop)
   assert size==[base[0]+114,base[1]+78],(base,size)
   outside();reload();hit('term','MMIO')
   assert dims(pop)==size
   tap('修改这条')
   assert dims(panel)==wanted
   tap('固定到底部')
   assert q('.recall-position').inner_text()=='跟随选词'
   r=panel.bounding_box()
   assert r['x']>1100 and r['y']+r['height']>830,r
   assert r['y']+r['height']<q('.dock').bounding_box()['y']
   drag(grip,-60,-45);pinned=dims(panel)
   assert pinned==[wanted[0]+60,wanted[1]+45],(wanted,pinned)
   if os.getenv('QA_SCREEN'):t.screenshot(path='../pin725.png')
   outside();reload();write()
   assert dims(panel)==pinned and panel.bounding_box()['x']>1100
   resize(380,510);inside(panel)
   resize(1890);assert dims(panel)==pinned
   grip.dblclick();wait();assert dims(panel)[0]==535
   tap('关闭')
   assert not q('.definition-window').count()
   settings('跨页回看');assert dims(panel)[0]==370
   pref('记释义面板','follow');tap('关闭');reload();write()
   assert panel.bounding_box()['x'] <1100 and dims(panel)[0]==535
   tap('关闭');resize(360,460);hit('term','MMIO')
   inside(pop);resize(1890);inside(pop);assert dims(pop)==size
   print('PASS selection placement, resize, click-away save, hover and click, independent sizes, pinned placement, viewport clamp, reset, other panels')
  else:
   settings('连续书写');pref('双击页边空白处','block');tap('关闭')
   one=card('text')
   t.mouse.dblclick(157,360);wait(410)
   assert one.is_visible()
   outside();assert not db() and not one.count()
   t.mouse.dblclick(157,360);wait(410);kb.insert_text('访存跟踪的段落笔记')
   outside()
   assert not one.is_visible() and db()[0]['payload']['text']=='访存跟踪的段落笔记'
   reload();assert not one.is_visible()
   hit('local');assert '访存跟踪' in pop.inner_text()
   tap('打开笔记');wait(200);assert one.is_visible()
   editor=one.locator('.write-body')
   editor.click();kb.press('Control+End');kb.insert_text('，补充')
   t.evaluate("""()=>{const rt=mockAPI.runtime;window.original=rt.sendMessage;rt.sendMessage=async()=>({error:'模拟保存失败'})}""")
   outside();assert one.is_visible() and '补充' in editor.inner_text()
   t.evaluate('mockAPI.runtime.sendMessage=original')
   outside();assert not one.is_visible() and '补充' in db()[0]['payload']['text']
   print('PASS empty disposal, temporary editing, unnamed paragraph anchor, fail and retry, hidden after save')
   mark(False);tap('＋单词');wait(420)
   word=card('vocabulary')
   assert word.count() and not word.is_visible()
   hit('word','MMIO');assert '词卡' in pop.inner_text()
   assert not q('.markMenu').is_visible()
   tap('编辑词卡')
   assert q('.word-draft').is_visible() and q('.recall-position').is_visible()
   kb.press('Control+a');kb.insert_text('内存映射 I/O');outside()
   assert not word.is_visible()
   hit('word','MMIO');assert '内存映射 I/O' in pop.inner_text()
   tap('回原文');wait();assert word.is_visible()
   outside();assert not word.is_visible()
   t.mouse.move(155,360);paste(base64.b64encode(a.screenshot()).decode(),True);wait(490)
   assert card('image').count() and not card('image').is_visible()
   hit('local');assert pop.locator('img').first.evaluate('img=>img.naturalWidth>0')
   outside()
   print('PASS vocabulary single click, return to card, image only in preview')
   resize(850);reload()
   assert not q('.card:visible').count() and not t.locator('ysyx-space').count()
   original_db=db()
   if os.getenv('QA_SCREEN'):t.screenshot(path='../reading725.png')
   settings();pref('页边卡片默认','auto');tap('关闭')
   assert not q('.card:visible').count() and not t.locator('ysyx-space').count()
   resize(1890);assert q('.card:visible').count()==3
   one.locator('.margin-write-fold').click();wait(420)
   assert one.locator('.pill').is_visible()
   original_db=db()
   resize(850);assert not q('.card:visible').count()
   hit('local');pop.locator('section').filter(has_text='访存跟踪').get_by_text('打开笔记').click();wait()
   assert editor.is_visible() and not one.locator('.keep-open').is_visible()
   one.locator('.margin-write-fold').click();wait()
   assert not one.is_visible() and db()==original_db
   settings();pref('单词卡','show');tap('关闭')
   assert word.is_visible() and not one.is_visible() and t.locator('ysyx-space').count()
   settings();pref('单词卡','inherit');pref('页边卡片默认','marks');tap('关闭')
   assert not t.locator('ysyx-space').count() and original_db==db()
   hit('local');pop.get_by_text('打开笔记',exact=True).first.click();wait()
   assert q('.card.reading-overlay:visible').count()==1 and not t.locator('ysyx-space').count()
   outside()
   tap('留白');a.click(position={'x':26,'y':10});wait(410)
   assert q('.paper').is_visible()
   kb.insert_text('留白一直在');wait(670)
   reload();assert q('.paper').is_visible() and '留白一直在' in q('.paper').inner_text()
   assert not q('.card:visible').count()
   settings();pref('未匹配笔记的段落标记','no');tap('关闭');assert not markPoint('local')
   tap('索引');q('.panel .name').filter(has_text='访存跟踪').click();wait()
   assert one.is_visible()
   outside();assert not one.is_visible()
   print('PASS no spacer, auto and per-kind overrides, no note mutation, narrow overlay, paper preserved, index fallback')
  assert not errors,errors
  exit()
 if os.getenv('NAMED724') or os.getenv('EMPTY724'):
  kb=t.keyboard
  def settings(title):
   tap('更多');tap('显示设置');q('.display-tabs').get_by_text(title,exact=True).click()
  def pref(label,value):
   setting(label).select_option(value);wait(160)
  def outside():
   a.click(position={'x':12,'y':11});wait(370)
  def newnote(x=157,y=360):
   t.mouse.dblclick(x,y);wait(410)
   assert q('.card[data-kind=text] .write-body').last.evaluate('e=>e===e.getRootNode().activeElement')
  def name(note,title,enter=True):
   note.locator('.write-title').click();wait(200)
   field=q('.title-input .write-line-body')
   field.fill(title)
   if enter:kb.press('Enter');wait(370)
   else:outside()
   assert not field.count()
   assert note.locator('.write-title,.pill').first.inner_text()==title
  def hits():
   return t.evaluate("""()=>Array.from(CSS.highlights.get('margin-recall-term')||[]).map(r=>r.toString())""")
  def openhit(word):
   pt=t.evaluate("""word=>{const r=Array.from(CSS.highlights.get('margin-recall-term')).find(r=>r.toString()===word).getClientRects()[0];return [r.left+4,r.top+6]}""",word)
   t.mouse.click(*pt);wait()
   assert q('.recall-pop').is_visible()
  def otherpage():
   t.goto('https://ysyx.oscc.cc/docs/2407/d/match.html');wait(620)
  one=card('text')
  if os.getenv('NAMED724'):
   newnote();kb.insert_text('查看读取和写入');wait(630)
   assert not hits()
   name(one,'时钟',False)
   assert hits()==['时钟'] and db()[0]['payload']['text']=='查看读取和写入'
   otherpage();assert hits()==['时钟']
   openhit('时钟')
   assert '查看读取和写入' in q('.recall-pop').inner_text()
   q('.recall-pop').get_by_text('打开笔记',exact=True).click();wait(900)
   assert t.url.startswith(url+'#ysyx-note-')
   name(one,'连接设备');assert hits()==['连接设备']
   print('PASS standalone title, body not used as keyword, outside save, cross-chapter popup, jump and rename')
   mark(False);tap('＋文字');wait(240);kb.insert_text('这是按自定义标题匹配的内容');wait(620)
   linked=q('.card[data-kind=text]').last
   assert 'MMIO' in hits(),hits()
   name(linked,'时钟')
   otherpage()
   assert set(hits())=={'时钟','连接设备'},hits()
   openhit('时钟');assert '按自定义标题匹配' in q('.recall-pop').inner_text()
   kb.press('Escape');wait(160)
   for mode, expected in [('selection',{'MMIO'}),('both',{'MMIO','时钟','连接设备'}),('title',{'时钟','连接设备'}),('prefer',{'时钟','连接设备'})]:
    settings('跨页回看');pref('文字笔记匹配方式',mode);tap('关闭')
    assert set(hits())==expected,(mode,hits())
   print('PASS selected text + writing, original selection fallback, all four matching modes')
   settings('跨页回看');pref('显示文字笔记','no');tap('关闭');assert not hits()
   settings('跨页回看');pref('显示文字笔记','yes');pref('文字笔记匹配方式','title');tap('关闭')
   t.reload();wait(650);assert set(hits())=={'时钟','连接设备'}
   mark(False);tap('＋文字');kb.insert_text('没有标题的内容');wait(510)
   assert 'MMIO' not in hits()
   print('PASS recall disable, title-only persisted, untitled selection ignored')
  else:
   def clean():
    assert not q('.card[data-kind=text]').count() and not db()
    assert not t.evaluate("""()=>Object.keys(JSON.parse(localStorage.DB||'{}')).some(k=>/^margin7:[rah]:/.test(k))""")
   newnote();assert not db()
   t.mouse.move(1100,330);wait(410);assert one.is_visible()
   outside();clean()
   newnote();kb.press('Escape');wait(270);clean()
   newnote();kb.press('Control+Enter');wait(270);clean()
   newnote();kb.insert_text('   ');wait(580);outside();clean()
   newnote();one.locator('.margin-write-fold').click();wait(340);clean()
   newnote();t.reload();wait(540);clean()
   print('PASS no storage, trash, history or assets for untouched double-click, Escape, spaces, fold, reload')
   settings('连续书写');pref('双击新建页边笔记后','fold');tap('关闭')
   newnote();outside();clean()
   newnote();name(one,'时钟',False)
   assert db()[0]['payload']['title']=='时钟' and one.locator('.pill').is_visible()
   one.locator('.pill').click();wait();outside()
   assert db()[0]['payload']['title']=='时钟' and len(db())==1
   newnote(1640)
   ed=q('.card .write-body').last
   data=base64.b64encode(a.screenshot()).decode()
   ed.evaluate("""(e,value)=>{
    const clip=new DataTransfer()
    clip.items.add(new File([Uint8Array.from(atob(value),c=>c.charCodeAt(0))],'截图.png',{type:'image/png'}))
    e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))
   }""",data)
   outside();wait(490)
   assert len(db())==2 and len(db()[1]['assetIds'])==1,db()
   print('PASS title alone and image alone survive auto-fold, no empty note in fold mode')
   newnote(157,610)
   t.evaluate("""()=>{const rt=mockAPI.runtime;window.normalSend=rt.sendMessage;rt.sendMessage=async()=>({error:'写入失败'})}""")
   kb.insert_text('重试时要保留');outside()
   assert ed.is_visible() and '重试时要保留' in ed.inner_text() and len(db())==2
   t.evaluate('mockAPI.runtime.sendMessage=normalSend;void 0')
   outside();assert len(db())==3 and db()[-1]['payload']['text']=='重试时要保留'
   settings('连续书写');pref('双击后没有输入','keep');pref('双击新建页边笔记后','keep');tap('关闭')
   newnote(1640,640);outside()
   assert len(db())==4 and db()[-1]['payload']['text']==''
   t.reload();wait(630);assert len(db())==4
   print('PASS failed first save never discards edits, manual keep-empty preference preserved')
  assert not errors,errors
  c.close();exit()
 if os.getenv('DRAFT723') or os.getenv('PREF723'):
  kb=t.keyboard
  def outside(delay=350):
   a.click(position={'x':24,'y':9});wait(delay)
  def settings():
   tap('更多');tap('显示设置');q('.display-tabs').get_by_text('连续书写',exact=True).click()
  def pref(label,value=None):
   field=setting(label)
   if value:field.select_option(value);wait(120)
   return field.input_value()
  def open_word():
   pos=t.evaluate("""()=>{let r=Array.from(CSS.highlights.get('margin-recall-term'))[0].getClientRects()[0];return [r.left+7,r.top+7]}""")
   t.mouse.click(*pos);wait()
  def edit():
   open_word();tap('修改这条');wait(120)
  def define():
   mark(False);tap('记释义')
  ed=q('.recall-input .write-body')
  if os.getenv('DRAFT723'):
   if os.getenv('D5_HTML'):
    a=t.locator('p').filter(has_text='我们知道RISC-V处理器通过MMIO访问外设').first
    a.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})');wait(440)
    def define():
     a.evaluate("""e=>{
       const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),r=new Range()
       let text
       while(text=w.nextNode()){
        const at=text.data.indexOf('访问内存')
        if(at<0)continue
        r.setStart(text,at);r.setEnd(text,at+4);break
       }
       const sel=getSelection();sel.removeAllRanges();sel.addRange(r)
       e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0}))
     }""")
     wait(140);tap('记释义')
   define();outside()
   assert not db() and not ed.count()
   define();kb.insert_text('访问内存分为读内存和写内存')
   outside()
   assert not ed.count() and len(db())==1 and '读内存' in db()[0]['payload']['text']
   first=db()[0];edit()
   kb.press('Control+End');kb.press('Enter');kb.insert_text('load [LB, LH, LW, LBU, LHU]')
   kb.press('Enter');kb.insert_text('store')
   if os.getenv('QA_SCREEN'):q('.panel').screenshot(path='../draft723.png')
   outside()
   updated=db()[0]
   assert not ed.count() and len(db())==1 and updated['id']==first['id']
   assert updated['createdAt']==first['createdAt'] and updated['payload']['text'].endswith('store')
   t.reload();wait(650)
   if os.getenv('D5_HTML'):
    a.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})');wait(400)
   edit()
   assert 'LHU' in ed.inner_text() and 'store' in ed.inner_text()
   outside();assert db()==[updated]
   print('PASS no empty entry, automatic creation and in-place correction on lecture click, reload and no-op open')
   edit()
   kb.press('Control+End');kb.press('Enter');kb.insert_text('···c');kb.press('Enter');kb.type('int val = 3;')
   kb.press('Control+Enter')
   data=base64.b64encode(a.screenshot()).decode()
   ed.evaluate("""(e,value)=>{
     const clip=new DataTransfer()
     clip.items.add(new File([Uint8Array.from(atob(value),c=>c.charCodeAt(0))],'截图.png',{type:'image/png'}))
     e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))
   }""",data)
   outside(600)
   assert not ed.count() and len(db()[0]['assetIds'])==1 and len(db())==1
   edit()
   assert ed.locator('img').count()==1 and 'int val = 3;' in ed.inner_text()
   kb.press('Control+End');kb.insert_text('失败时保留')
   t.evaluate("""()=>{const rt=mockAPI.runtime;window.normalSend=rt.sendMessage;rt.sendMessage=async()=>({error:'模拟存储失败'})}""")
   outside()
   assert ed.is_visible() and q('.draft-actions .write-error').is_visible()
   assert '失败时保留' in ed.inner_text() and '失败时保留' not in db()[0]['payload']['text']
   tap('更多');wait(190)
   assert ed.is_visible() and not q('.command-list').is_visible()
   t.evaluate("""()=>{mockAPI.runtime.sendMessage=normalSend}""")
   outside();assert not ed.count() and '失败时保留' in db()[0]['payload']['text']
   assert len(db()[0]['assetIds'])==1
   print('PASS code and image preserved, save failure keeps editor and blocks replacement, retry saves original')
   first=db()[0]
   open_word();tap('＋ 新增理解');kb.insert_text('新记录')
   t.evaluate("""()=>{const paused=new Promise(resolve=>window.releaseSave=resolve);
    mockAPI.runtime.sendMessage=async m=>{await paused;return normalSend(m)}}""")
   outside(120);outside(100);assert ed.is_visible()
   ed.click();kb.press('Control+End');kb.insert_text('，接着写')
   t.evaluate("""()=>{mockAPI.runtime.sendMessage=normalSend;releaseSave()}""");wait(650)
   assert ed.is_visible() and '接着写' in ed.inner_text()
   outside()
   assert db()[0]==first and len(db())==2 and db()[1]['payload']['text']=='新记录，接着写'
   open_word();tap('＋ 新增理解');tap('带入上次内容');outside()
   assert len(db())==2 and not ed.count()
   print('PASS delayed create + repeat outside + re-entry saves exactly one new record, unchanged copy does not duplicate')
   if os.getenv('D5_HTML'):assert db()[0]['payload']['word']=='访问内存'
   mark(False);tap('＋单词')
   word=card('vocabulary')
   word.locator('.lex-meaning').click();wait()
   field=q('.word-draft .write-body')
   kb.press('Control+a');kb.insert_text('存储器，内存')
   tap('更多');wait(520)
   assert q('.command-list').is_visible() and not field.count()
   assert '存储器，内存' in word.locator('.lex-meaning').inner_text()
   tap('关闭')
   t.reload();wait(620)
   assert '存储器，内存' in word.locator('.lex-meaning').inner_text()
   print('PASS vocabulary edit then switch to another panel, reload persisted result')
  else:
   settings()
   assert pref('释义点到外面时')=='save' and pref('双击新建页边笔记后')=='keep'
   pref('双击新建页边笔记后','fold');pref('展开笔记摘要','double')
   pref('展开已有笔记后','keep');pref('释义点到外面时','manual')
   if os.getenv('QA_SCREEN'):q('.panel').screenshot(path='../pref723.png')
   tap('关闭');t.reload();wait(630)
   t.mouse.dblclick(157,360);wait(550)
   w=card('text');body=w.locator('.write-body');pill=w.locator('.pill')
   assert body.is_visible() and body.evaluate('e=>e===e.getRootNode().activeElement')
   kb.insert_text('双击页边后输入');outside()
   assert pill.is_visible() and db()[0]['layout']['collapsed'] and db()[0]['payload']['text']=='双击页边后输入'
   pill.click();wait();assert not body.count()
   pill.dblclick();wait()
   assert body.is_visible() and '双击页边后输入' in body.inner_text()
   outside();assert body.is_visible() and not db()[0]['layout']['collapsed']
   w.locator('.margin-write-fold').click();wait(260)
   pill.focus();kb.press('Enter');wait(310);assert body.is_visible()
   print('PASS preferences persist, double-click auto-folds after saving, single ignored, double and keyboard expand persistently')
   define();kb.insert_text('手动保存时也别丢')
   outside()
   assert ed.is_visible() and len(db())==1 and '手动保存时也别丢' in ed.inner_text()
   tap('更多');wait();assert ed.is_visible() and not q('.command-list').is_visible()
   tap('保存释义');wait()
   assert not ed.count() and len(db())==2
   edit();kb.insert_text('放弃这个修改')
   t.evaluate('window.originalConfirm=window.confirm;window.confirm=()=>false')
   tap('放弃修改');assert ed.is_visible()
   t.evaluate('window.confirm=window.originalConfirm');tap('放弃修改')
   assert not ed.count() and db()[1]['payload']['text']=='手动保存时也别丢'
   settings();pref('释义点到外面时','keep');tap('关闭')
   open_word();tap('＋ 新增理解');kb.insert_text('补充')
   outside();assert ed.is_visible() and len(db())==3 and db()[-1]['payload']['text']=='补充'
   ed.click();kb.press('Control+End');kb.insert_text('内容');outside()
   assert ed.is_visible() and len(db())==3 and db()[-1]['payload']['text']=='补充内容'
   tap('关闭');wait(150);assert not ed.count() and len(db())==3
   print('PASS save and keep open reuses the same id across edits, explicit close works')
   settings();tap('恢复本组默认');wait()
   assert pref('释义点到外面时')=='save' and pref('双击新建页边笔记后')=='keep'
   assert pref('展开笔记摘要')=='single' and pref('展开已有笔记后')=='fold'
   tap('关闭')
   print('PASS manual mode retains unsaved draft, discard requires confirmation, reset group restores defaults')
  assert not errors,errors
  c.close();exit()
 if os.getenv('AUTOFOLD722'):
  kb=t.keyboard
  def outside():
   a.click(position={'x':30,'y':10});wait(200)
  def isfolded(node):
   return node.locator('.pill').is_visible() and not node.locator('.write-body').count()
  t.mouse.dblclick(157,360);wait(500)
  w=card('text');ed=w.locator('.write-body')
  kb.insert_text('想不到啊？一个个理解？ 访问内存');wait(520)
  outside();assert ed.is_visible() and not w.locator('.keep-open').is_visible()
  w.locator('.margin-write-fold').click();wait()
  before=db()[0];assert before['layout']['collapsed'] and isfolded(w)
  w.locator('.pill').click();wait()
  assert ed.is_visible() and db()[0]==before
  t.mouse.move(1000,450);wait(550)
  assert ed.is_visible()
  outside();assert isfolded(w) and db()[0]==before
  print('PASS fresh notes stay open, summary opens temporarily, pointer departure ignored, click away has no storage changes')
  w.hover();w.locator('.fold-btn').click();wait()
  ed.click();kb.press('Control+End');kb.insert_text('，读寄存器')
  ed.evaluate("""el=>el.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,composed:true,isComposing:true}))""")
  wait(55);assert ed.is_visible()
  outside();assert isfolded(w)
  assert db()[0]['layout']['collapsed'] and db()[0]['payload']['text'].endswith('读寄存器')
  w.locator('.pill').click();wait()
  ed.click();kb.press('Control+End');kb.press('Enter');kb.insert_text('···c');kb.press('Enter');kb.type('inc')
  menu=w.locator('.assist');menu.wait_for(state='visible')
  kb.press('Escape');wait(150);assert ed.is_visible() and not menu.count()
  kb.press('Escape');wait();assert isfolded(w)
  w.locator('.pill').click();wait();assert ed.locator('pre code').inner_text()=='inc'
  w.locator('.margin-write-fold').click();wait();assert isfolded(w)
  print('PASS fast edits save before close, composition and completions own Escape, code survives reopen, footer close')
  t.mouse.dblclick(1640,390);wait(510);kb.insert_text('第二条笔记');wait(540)
  other=q('.card[data-kind=text]').last
  other.locator('.margin-write-fold').click();wait()
  w.locator('.pill').click();wait()
  w.locator('.write-title').click();wait()
  assert q('.panel').is_visible() and ed.is_visible()
  q('.panel').get_by_text('关闭',exact=True).first.click();wait()
  assert ed.is_visible()
  other.locator('.pill').click();wait()
  assert isfolded(w) and other.locator('.write-body').is_visible()
  w.locator('.pill').click();wait()
  assert isfolded(other) and ed.is_visible()
  w.hover();w.locator('.keep-open').click();wait();outside()
  assert ed.is_visible() and not db()[0]['layout']['collapsed']
  other.locator('.pill').click();wait()
  assert ed.is_visible() and other.locator('.write-body').is_visible()
  t.reload();wait(580)
  assert ed.is_visible() and isfolded(other)
  print('PASS title panel, switching previews, pinned note unaffected, refresh restores the intended state')
  other.locator('.pill').click();wait()
  note=other.locator('.write-body')
  note.click();kb.press('Control+End')
  t.evaluate("""()=>{const rt=mockAPI.runtime;window.normalSend=rt.sendMessage;rt.sendMessage=async()=>({error:'模拟保存失败'})}""")
  kb.insert_text('，这段要保留');outside()
  assert note.is_visible() and other.locator('.write-error').count()==1
  assert '这段要保留' in note.inner_text()
  t.evaluate("""()=>{mockAPI.runtime.sendMessage=normalSend}""")
  outside();assert isfolded(other)
  other.locator('.pill').click();wait()
  assert '这段要保留' in note.inner_text()
  note.click();kb.press('Control+End')
  t.evaluate("""()=>{const paused=new Promise(resolve=>window.releaseSave=resolve);
    mockAPI.runtime.sendMessage=async m=>{await paused;return normalSend(m)}}""")
  kb.insert_text('，继续');outside();assert note.is_visible()
  note.click();kb.press('Control+End');kb.insert_text('编辑')
  t.evaluate("""()=>{mockAPI.runtime.sendMessage=normalSend;releaseSave()}""");wait(480)
  assert note.is_visible() and '继续编辑' in note.inner_text()
  outside();assert isfolded(other)
  print('PASS failed save retains the draft, retry works, returning during a delayed save cancels dismissal')
  mark(False);tap('＋代码');wait()
  kb.type('int n = 12;');codecard=card('code')
  codecard.locator('.margin-write-fold').click();wait();assert isfolded(codecard)
  codecard.locator('.pill').click();wait()
  assert codecard.locator('pre').inner_text()=='int n = 12;'
  outside();assert isfolded(codecard) and ed.is_visible()
  print('PASS dedicated code note auto-folds while pinned text stays open')
  assert not errors,errors
  exit()
 if os.getenv('POPUP721'):
  kb=t.keyboard
  tap('留白');a.click(position={'x':22,'y':12});wait(450)
  editor=q('.paper .write-body')
  code=editor.locator('pre code')
  menu=q('.assist')
  def key(k):kb.press(k);wait(65)
  def popup():
   menu.wait_for(state='visible');wait(75)
   return menu.bounding_box()
  def stable():
   return [q(s).bounding_box() for s in ['.paper','.write-code-head','.write-code pre code','.paper-tail']]
  def focused(e):
   return e.evaluate('e=>e.getRootNode().activeElement===e')
  kb.insert_text('···c');key('Enter')
  kb.insert_text('#include <stdio.h>');key('Enter');key('Enter');kb.type('i');wait(170)
  start=stable()
  kb.type('nc');r=popup()
  token=editor.locator('.suggestion').first.bounding_box()
  assert stable()==start and not editor.locator('.assist').count()
  assert r['y']>token['y']+token['height'] and abs(r['x']-token['x'])<2,(r,token)
  assert menu.locator('button').all_text_contents()==['include','include <…>']
  key('ArrowDown')
  assert menu.locator('[aria-selected=true]').inner_text()=='include <…>'
  key('Tab')
  assert code.inner_text().endswith('include <>') and not menu.count()
  kb.type('stdio.h')
  assert code.inner_text().endswith('include <stdio.h>') and focused(editor)
  assert stable()==start
  print('PASS zero geometry delta through open and acceptance, prefix anchoring and Tab snippet')
  key('End');key('Enter');kb.type('pr');popup();kb.type('i');popup()
  key('Escape')
  assert focused(editor) and not menu.count()
  kb.type('n');wait()
  assert not menu.count() and code.inner_text().endswith('prin')
  key('Enter');kb.type('pri');popup()
  if os.getenv('TOUCH52'):menu.get_by_text('printf',exact=True).tap()
  else:menu.get_by_text('printf',exact=True).click()
  wait(190)
  assert focused(editor) and code.inner_text().endswith('printf') and not menu.count(),(focused(editor),code.inner_text(),menu.count())
  print('PASS Escape keeps caret, acceptance by pointer, no second unsolicited popup')
  key('Enter');kb.type('inc');r=popup()
  t.evaluate('window.scrollBy(0,130)');wait()
  assert abs((popup()['y']-r['y'])+130)<2
  t.evaluate('window.scrollTo(0,0)');wait()
  token=editor.locator('.suggestion').first.bounding_box()
  height=int(token['y']+token['height']+30)
  t.set_viewport_size({'width':1890,'height':height});wait()
  r=popup();token=editor.locator('.suggestion').first.bounding_box()
  assert r['y']+r['height']<token['y'],(r,token)
  key('Escape')
  t.set_viewport_size({'width':390,'height':900});wait(380)
  key('Enter');kb.insert_text(' ' * 76);kb.type('inc');wait()
  pre=editor.locator('pre')
  pre.evaluate('e=>e.scrollLeft=e.scrollWidth');wait()
  r=popup()
  assert r['x']>=7 and r['x']+r['width']<=383,r
  pre.evaluate('e=>e.scrollLeft=0');wait()
  assert menu.is_hidden()
  pre.evaluate('e=>e.scrollLeft=e.scrollWidth');popup()
  key('Control+Enter')
  assert not menu.count() and focused(editor)
  print('PASS scroll, bottom flip, narrow viewport, clipped token, re-entry and Ctrl+Enter')
  t.set_viewport_size({'width':1300,'height':960});wait(300)
  kb.insert_text('···c');key('Enter');kb.type('inc');popup()
  cdp=c.new_cdp_session(t)
  cdp.send('Input.imeSetComposition',{'text':'zhong','selectionStart':5,'selectionEnd':5})
  wait(140);assert not menu.count()
  cdp.send('Input.insertText',{'text':'中'});wait(320)
  assert not menu.count()
  key('Enter');kb.type('pri');popup()
  a.click(position={'x':26,'y':10});wait()
  assert not menu.count()
  mark(False);tap('记释义')
  draft=q('.recall-input .write-body')
  kb.insert_text('···c');key('Enter');kb.type('inc');popup();key('Escape')
  assert draft.is_visible() and focused(draft) and not menu.count()
  key('Enter');kb.type('pri');popup()
  tap('关闭');wait()
  assert not menu.count() and not draft.count()
  assert not errors,errors
  print('PASS IME, blur, Escape in draft, dismissal and cleanup')
  c.close();exit()
 if os.getenv('KEYS72'):
  kb=t.keyboard
  tap('留白');a.click(position={'x':26,'y':10});wait(400)
  ed=q('.paper .write-body')
  def key(k):kb.press(k);wait(25)
  def put(text):kb.insert_text(text);wait(25)
  def body():return ed.evaluate("""e=>Array.from(e.children).map(n=>n.matches('.write-code')?['code',n.querySelector('code').textContent]:['p', n.textContent])""")
  def clear():
   key('Control+a');key('Backspace')
   assert body()==[['p','']],body()
  def check(code,prose):
   assert body()==[['code',code],['p',prose]],body()
   assert ed.evaluate('e=>e.getRootNode().activeElement===e')
  def pastecode(text):
   ed.evaluate("""(e,value)=>{const clip=new DataTransfer();clip.setData('text/plain',value);
   e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))}""",text)
   wait(150)
  def ime_event():
   return ed.evaluate("""e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,isComposing:true,cancelable:true,bubbles:true}))""")
  for first,close,finish in [('···c','····','Enter'),('····c','···','Enter'),('····','····','Space'),('｀｀｀c','｀｀｀｀','Enter'),('\x60'*3+'c','\x60'*4,'Enter'),('···','　···','Enter')]:
   clear()
   put(first);key('Enter')
   put('int pc = 16;');key('Enter');put(close);key(finish)
   put('继续记录 PC 的变化。')
   check('int pc = 16;','继续记录 PC 的变化。')
   if first=='···c':
    assert ed.locator('.hljs-number').inner_text()=='16'
    if os.getenv('CHECK_UI'):q('.paper').screenshot(path='../keys72.png')
  print('PASS 3/4 Chinese, fullwidth and ASCII fences, Space and Ctrl+Enter exits, syntax and focus')
  clear()
  put('···c');key('Space');kb.type('int n = 1; ');put('····');key('Enter');put('后文')
  check('int n = 1;','后文')
  clear();put('···sv logic x; ····');key('Enter');put('下一步')
  check('logic x;','下一步')
  assert ed.locator('select').input_value()=='sv'
  clear();put('··· ····');key('Enter');put('后文');check('','后文')
  clear();put('···');key('Space');put('····');key('Enter');put('后文');check('','后文')
  print('PASS typed inline pair and whole-line IME commit including empty pairs')
  clear();put('···c')
  assert ime_event() and body()==[['p','···c']],body()
  key('Enter')
  put('puts("···");');key('Enter');put('// ···');key('Enter');put('····')
  assert ime_event() and body()[0][1].endswith('····'),body()
  key('Enter');check('puts("···");\n// ···','')
  key('Control+z')
  assert body()[0]==['code','puts("···");\n// ···\n····'],body()
  key('Control+y');put('释义')
  check('puts("···");\n// ···','释义')
  print('PASS IME confirmation, literal markers in code, undo and redo')
  clear();pastecode('···c\r\nint n = 42;\r\n····');put('粘贴后直接打字')
  check('int n = 42;','粘贴后直接打字')
  clear();put('···c');key('Enter');pastecode('···c\nx\n····')
  assert body()[0][1]=='···c\nx\n····',body()
  key('Control+Enter');put('保留字面量');check('···c\nx\n····','保留字面量')
  clear();put('上文');key('Enter');put('下文');key('Home');key('Enter');key('ArrowUp')
  put('···sv');key('Enter');put('wire x;');key('Enter');put('····');key('Enter');put('中间段')
  expected=[['p','上文'],['code','wire x;'],['p','中间段'],['p','下文']]
  assert body()==expected,body()
  wait(640);t.reload();wait(550)
  assert body()==expected,body()
  assert not errors,errors
  print('PASS paste, no nested conversion, existing paragraphs retained, autosave and reload')
  c.close();exit()
 if os.getenv('DICT71'):
  def choose(word,action='＋单词'):
   a.evaluate("""(n,word)=>{let r=document.createRange(),w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),x;
   while(x=w.nextNode()){const k=x.data.indexOf(word);if(k<0)continue;r.setStart(x,k);r.setEnd(x,k+word.length);break}
   if(r.collapsed)throw Error(word);const s=getSelection();s.removeAllRanges();s.addRange(r);
   n.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0}))}""",word)
   wait(150);tap(action);wait(320)
  def payload(word,kind='vocabulary'):
   return next(n['payload'] for n in db() if n['kind']==kind and n['payload']['word']==word)
  def prefer(value):
   tap('更多');tap('显示设置')
   q('.display-tabs').get_by_text('英语词卡',exact=True).click()
   setting('新词卡释义').select_option(value)
   wait();tap('关闭');wait()
  assert not dictRequests
  choose('Significant')
  word=card('vocabulary')
  assert '重要的' in payload('Significant')['text'] and 'sig' in word.locator('.lex-phonetic').inner_text()
  assert len(dictRequests)==1,dictRequests
  if os.getenv('CHECK_UI'):word.screenshot(path='../dict-word.png')
  print('PASS local one-click English definition and phonetics, a single shard on demand')
  choose('registers')
  assert payload('registers')['text']=='寄存器，注册' and payload('registers')['lemma']=='register'
  choose('peripherals','记释义')
  ed=q('.recall-input .write-body')
  assert not ed.inner_text().strip()
  t.keyboard.insert_text('这是我自己整理的笔记。')
  data=base64.b64encode(a.screenshot()).decode()
  ed.evaluate("""(e,value)=>{const clip=new DataTransfer();clip.items.add(new File([Uint8Array.from(atob(value),c=>c.charCodeAt(0))],'shot.png',{type:'image/png'}));e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))}""",data)
  wait(400)
  assert q('.lex-sense').inner_text()=='外设'
  q('.lex-import select').select_option(label='ECDICT')
  if os.getenv('CHECK_UI'):q('.panel').screenshot(path='../dict-lookup.png')
  tap('导入释义')
  assert '外围设备' in ed.inner_text() and '我自己' in ed.inner_text() and ed.locator('img').count()==1,ed.inner_text()
  original=ed.inner_text()
  tap('导入释义')
  assert ed.inner_text()==original
  assert not any(n['kind']=='recall' for n in db())
  tap('保存释义');wait()
  p1=payload('peripherals','recall')
  assert '外围设备' in p1['text'] and '我自己' in p1['text'] and any(x['type']=='image' for x in p1['doc']['content'])
  print('PASS lemma, lecture priority, rich draft append, picture preservation, deduplication and explicit save')
  prefer('general');choose('buffer')
  assert '[计]' in payload('buffer')['text'],payload('buffer')['text']
  prefer('manual')
  before=len(dictRequests)
  choose('written')
  assert not payload('written')['text'] and len(dictRequests)==before
  w=q('.card[data-kind=vocabulary]').filter(has_text='written').first
  w.locator('.lex-dictionary').click();wait()
  assert '原形 write' in q('.lex-import').inner_text()
  if os.getenv('CHECK_UI'):q('.panel').screenshot(path='../dict-edit.png')
  tap('导入释义')
  assert '写入' in q('.word-draft .write-body').inner_text()
  q('.lex-import select').select_option(label='ECDICT');tap('导入释义');tap('保存释义');wait()
  assert '书面的' in payload('written')['text'] and '写入' in payload('written')['text']
  choose('sophisticated')
  emptycard=q('.card[data-kind=vocabulary]').filter(has_text='sophisticated').first
  emptycard.locator('.lex-fill').click();wait(390)
  assert '复杂的' in payload('sophisticated')['text']
  assert not emptycard.locator('.lex-fill').count() and not q('.panel').is_visible()
  prefer('technical');choose('zzqxzzqxyz')
  assert not payload('zzqxzzqxyz')['text']
  before=len(dictRequests)
  t.reload();wait(780)
  assert before==len(dictRequests)
  assert payload('peripherals','recall')==p1 and '书面的' in w.locator('.lex-meaning').inner_text()
  assert '原形 write' in w.locator('.lex-phonetic').inner_text()
  assert not errors,errors
  print('PASS language setting, manual mode, source picker, blank fallback and persistence without fresh lookups')
  c.close();exit()
 if os.getenv('RICH7'):
  kb=t.keyboard
  def open_word():
   pos=t.evaluate("""()=>{let r=Array.from(CSS.highlights.get('margin-recall-term'))[0].getClientRects()[0];return [r.left+7,r.top+7]}""")
   t.mouse.click(*pos);wait()
  def putimg(ed):
   data=base64.b64encode(a.screenshot()).decode()
   ed.evaluate("""(e,value)=>{
     const clip=new DataTransfer()
     clip.items.add(new File([Uint8Array.from(atob(value),c=>c.charCodeAt(0))],'截图.png',{type:'image/png'}))
     e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))
   }""",data);wait(450)
  mark(False);tap('记释义')
  ed=q('.recall-input .write-body')
  assert ed.evaluate('e=>e===e.getRootNode().activeElement') and not q('textarea').count()
  kb.insert_text('访问设备时，可以像访问内存一样读写指定地址。')
  kb.press('Enter');kb.insert_text('···c');kb.press('Enter');kb.type('int pc = 16;');wait()
  assert ed.locator('.hljs-number').inner_text()=='16'
  kb.press('Control+Enter');putimg(ed);ed.get_by_text('50%',exact=True).click();wait()
  kb.insert_text('回到正文');wait(600)
  if os.getenv('QA_SCREEN'):q('.panel').screenshot(path='../recall7.png')
  assert len(db())==0,db()
  tap('保存释义');wait()
  assert len(db())==1 and len(db()[0]['assetIds'])==1
  t.reload();wait(550);open_word()
  pop=q('.recall-pop')
  assert pop.locator('.writing-preview pre').inner_text()=='int pc = 16;'
  assert pop.locator('img').evaluate("e=>e.naturalWidth>0")
  tap('修改这条');wait()
  assert ed.locator('img').evaluate('e=>e.offsetWidth>10')
  assert '回到正文' in ed.inner_text()
  kb.insert_text('修改');tap('保存修改');wait()
  assert len(db())==1 and '修改' in db()[0]['payload']['text']
  open_word();tap('＋ 新增理解');tap('带入上次内容')
  assert '修改' in ed.inner_text() and ed.locator('img').count()==1
  kb.insert_text('第二条');kb.press('Control+Enter');wait(650)
  assert len(db())==2 and db()[0]['assetIds']!=db()[1]['assetIds'] and len(db()[1]['assetIds'])==1
  assert '第二条' in db()[1]['payload']['text']
  print('PASS rich definition, local picture, code, preview, explicit save, edit and copy')
  mark(False);tap('＋单词')
  word=card('vocabulary')
  word.locator('.lex-meaning').click();wait()
  field=q('.word-draft .write-body')
  kb.press('Control+a');kb.insert_text('词卡中的解释');kb.press('Enter');kb.insert_text('···sv');kb.press('Enter')
  kb.type('logic [7:0] io;');kb.press('Control+Enter');putimg(field)
  tap('保存释义');wait(400)
  assert word.locator('.lex-meaning pre').inner_text()=='logic [7:0] io;'
  assert word.locator('.lex-meaning img').evaluate('e=>e.naturalWidth>0')
  print('PASS rich vocabulary and local picture')
  t.mouse.dblclick(152,342);wait(480)
  note=card('text')
  assert note.locator('.write-body').is_visible()
  kb.insert_text('理解');kb.press('Enter');kb.insert_text('···c');kb.press('Enter');kb.type('pri');wait(180)
  print('Suggestions',note.locator('.assist').all_inner_texts())
  assert note.locator('.assist').is_visible()
  kb.press('Tab');wait(550)
  assert 'printf' in note.locator('pre').inner_text()
  note.locator('.write-title').click();wait()
  kb.insert_text('对照');kb.press('Enter');wait(450)
  assert note.locator('.write-title').inner_text()=='对照'
  mark(False);tap('＋代码');wait()
  kb.type('int sample = 12;');wait(580)
  assert card('code').locator('.write-code pre').inner_text()=='int sample = 12;'
  assert q('textarea').count()==0
  assert not errors,errors
  print('PASS Tiptap Suggestion, title, dedicated code start and no textarea')
  exit()
 if os.getenv('MIX61'):
  import zipfile
  kb=t.keyboard
  tap('留白');a.click(position={'x':26,'y':10});wait(410)
  ed=q('.write-body')
  kb.insert_text('···c');kb.press('Enter');kb.type('int pc = 0x40; // 文件输出');kb.press('Control+Enter')
  def largePhoto(target):
   target.evaluate("""async e=>{
    const canvas=document.createElement('canvas')
    canvas.width=1440;canvas.height=720
    const brush=canvas.getContext('2d')
    brush.fillStyle='#ffecd8';brush.fillRect(0,0,1440,720)
    brush.fillStyle='#754000';brush.font='bold 64px sans-serif'
    brush.fillText('实现 文件输出',80,148)
    brush.font='48px sans-serif'
    brush.fillText('把内存访问记录放在对应的读写位置。',80,300)
    brush.fillText('只打印需要看的地址范围。',80,410)
    brush.fillText('read_line()    /    write_line()',80,580)
    const clip=new DataTransfer()
    const data=await new Promise(resolve=>canvas.toBlob(resolve))
    clip.items.add(new File([data],'export.png',{type:'image/png'}))
    e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))
   }""")
   wait(520)
  largePhoto(ed)
  kb.insert_text('看一下调用顺序。');kb.press('Enter');kb.insert_text('···sv');kb.press('Enter')
  kb.type("logic [31:0] addr;");wait(610)
  def space():return next(n for n in db() if n['kind']=='space')
  def width():return next(i for i in space()['payload']['doc']['content'] if i['type']=='image')['attrs']['width']
  original=space()['assetIds']
  image=ed.locator('.write-image img')
  def box():return image.bounding_box()
  def bg():return ed.locator('.write-code').evaluate_all('es=>es.map(e=>getComputedStyle(e).backgroundColor)')
  def token():return ed.locator('.hljs-number').first.evaluate('e=>getComputedStyle(e).color')
  print('Initial light',bg(),token(),box())
  assert bg()==['rgb(246, 248, 250)']*2 and token()=='rgb(0, 92, 197)'
  ed.locator('.write-theme').first.click();wait()
  print('Changed dark',bg(),token())
  assert bg()==['rgb(13, 17, 23)']*2 and token()!='rgb(0, 92, 197)'
  def size(label):
   ed.locator('.write-image-tools').get_by_text(label,exact=True).click()
   wait(530)
  maximum=box()['width']
  h=q('.paper').bounding_box()['height']
  size('50%')
  print('50%',box(),width())
  assert abs(box()['width']-maximum/2)<1 and abs(box()['width']/box()['height']-2)<0.02
  assert q('.paper').bounding_box()['height'] < h-100
  size('25%');assert abs(box()['width']-maximum/4)<1
  kb.press('Control+z');wait(540)
  assert abs(box()['width']-maximum/2)<1,box()
  grip=ed.locator('[data-resize-handle]')
  grip.scroll_into_view_if_needed();wait()
  drag(grip,-92,-46);wait(500)
  reduced=width()
  print('Drag',box(),reduced)
  assert abs(reduced-maximum/2+92)<2 and abs(box()['height']*2-reduced)<1.5
  assert space()['assetIds']==original
  if os.getenv('TOUCH52'):
   grip.scroll_into_view_if_needed()
   pt=grip.bounding_box();x=pt['x']+12;y=pt['y']+12
   cdp=c.new_cdp_session(t)
   def touch(phase,points):
    cdp.send('Input.dispatchTouchEvent',{'type':phase,'touchPoints':points})
   touch('touchStart',[{'x':x,'y':y}])
   touch('touchMove',[{'x':x+60,'y':y+30}]);touch('touchEnd',[]);wait(660)
   assert abs(width()-reduced-60)<2,width()
   reduced=width()
  q('.paper-tail .fold-here').click();wait(310);q('.paper-toggle').click();wait(420)
  assert box()['width']==reduced
  t.reload();wait(600)
  assert width()==reduced and box()['width']==reduced and bg()==['rgb(13, 17, 23)']*2
  with t.expect_download(timeout=8000) as pkg:kb.press('Alt+Shift+e')
  with zipfile.ZipFile(pkg.value.path()) as z:
   assert ('width="'+str(reduced)+'"') in z.read('index.html').decode()
  ed.locator('.write-theme').first.click();wait()
  if os.getenv('QA_SCREEN'):q('.paper').screenshot(path='../mix61.png')
  size('原图');assert width() is None and box()['width']==maximum
  size('100%');assert abs(width()-maximum)<=1
  t.set_viewport_size({'width':390,'height':788});wait(380)
  assert ed.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  assert box()['width']<380 and abs(box()['width']/box()['height']-2)<0.02,box()
  ed.locator('.write-image-delete').click();wait(630)
  assert len(space()['assetIds'])==0 and ed.locator('.write-code').count()==2
  assert not errors,errors
  print('PASS two code blocks, GitHub palettes, image resizing via presets and drag, undo, reflow, fold, persistence, export, mobile, remove')
  exit()
 if os.getenv('DOUBLE61'):
  kb=t.keyboard
  t.mouse.dblclick(157,360);wait(550)
  w=card('text');ed=w.locator('.write-body')
  print('double',[(n['kind'],n['layout']['side']) for n in db()], q('.card').count())
  assert ed.evaluate('e=>e===e.getRootNode().activeElement') and not q('textarea').count()
  kb.insert_text('页边');wait(630)
  kb.insert_text('输入');kb.press('Enter');kb.insert_text('···c');kb.press('Enter')
  kb.type('int n = 10;');wait(610)
  assert ed.locator('.hljs-number').inner_text()=='10'
  assert '页边输入' in db()[0]['payload']['text']
  ed.locator('.write-theme').click();wait(200)
  kb.press('Control+Enter');kb.insert_text('结束');wait(550)
  assert db()[0]['payload']['text'].endswith('结束'),db()[0]['payload']
  if os.getenv('QA_SCREEN'):w.screenshot(path='../side61.png')
  w.locator('.margin-write-fold').click();wait();assert db()[0]['layout']['collapsed']
  w.hover();w.locator('.fold-btn').click();wait()
  assert '结束' in ed.inner_text()
  ed.locator('p').first.dblclick();wait()
  assert len(db())==1
  w.hover();w.locator('.keep-open').click();wait()
  t.reload();wait(590)
  assert '页边输入' in ed.inner_text()
  t.mouse.dblclick(1640,390);wait(510)
  assert len(db())==1 and q('.card[data-kind=text]').count()==2
  kb.insert_text('右侧');wait(560)
  assert len(db())==2 and all(n['kind']=='text' for n in db())
  assert any('右侧' in n['payload']['text'] for n in db())
  print('PASS double-click left & right, focus, autosave continuity, highlighter, fold, reload')
  tap('留白');a.click(position={'x':26,'y':10});wait(410)
  paper=q('.paper')
  if os.getenv('CANVAS61'):
   assert not paper.locator('.write-body').count()
  else:
   kb.insert_text('第一段');wait(540)
   q('.write-more').click();wait(130);paper.get_by_text('加高',exact=True).click();wait()
  bnd=paper.bounding_box()
  t.mouse.dblclick(bnd['x']+50,bnd['y']+bnd['height']-65);wait(520)
  assert len(db())==3 and paper.locator('.write-body').evaluate('e=>e===e.getRootNode().activeElement')
  kb.insert_text('继续');wait(610)
  assert next(n for n in db() if n['kind']=='space')['payload']['text'].endswith('继续')
  assert not q('textarea').count() and not errors,errors
  print('PASS double-click blank in paper reuses the document')
  exit()
 if os.getenv('WRITEEDGE6'):
  tap('留白');a.click(position={'x':26,'y':10});wait(390)
  ed=q('.write-body')
  cdp=c.new_cdp_session(t)
  cdp.send('Input.imeSetComposition',{'text':'liubai','selectionStart':6,'selectionEnd':6})
  wait(520)
  assert 'liubai' not in db()[0]['payload'].get('text','')
  cdp.send('Input.insertText',{'text':'留白'});wait(680)
  assert db()[0]['payload']['text']=='留白',db()[0]['payload']
  t.keyboard.press('ArrowLeft');q('.write-tools .write-add-code').click();wait()
  t.keyboard.type('int count = 16;');wait(620)
  assert [b['type'] for b in db()[0]['payload']['doc']['content']]==['paragraph','codeBlock','paragraph'],db()[0]['payload']
  assert ed.locator('pre').inner_text()=='int count = 16;'
  t.keyboard.press('Control+Enter');t.keyboard.type('next');wait()
  assert ed.locator('p').last.inner_text()=='白'
  t.keyboard.press('Control+End');t.keyboard.press('Enter')
  t.keyboard.type('``` ');t.keyboard.type('int a = 7;');wait(500)
  assert ed.locator('pre').last.inner_text()=='int a = 7;',db()[0]['payload']
  t.keyboard.press('Control+Enter')
  t.keyboard.insert_text('结束')
  ed.evaluate("""e=>{
   const clip=new DataTransfer()
   clip.items.add(new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),c=>c.charCodeAt(0))],'drop.png',{type:'image/png'}))
   const r=e.lastElementChild.getBoundingClientRect()
   e.dispatchEvent(new DragEvent('drop',{clientX:r.left+20,clientY:r.top+13,dataTransfer:clip,bubbles:true,composed:true,cancelable:true}))
  }""")
  wait(650)
  assert q('.write-image img').count()==1 and len(db()[0]['assetIds'])==1,db()[0]['payload']
  print('PASS IME composition, insert code in middle of text, auto highlight, space trigger, drop')
  assert not errors,errors
  exit()
 if os.getenv('WRITING6'):
  import zipfile
  kb=t.keyboard
  paper=q('.paper')
  ed=q('.write-body')
  def press(key):kb.press(key);wait(45)
  def enter(s):kb.insert_text(s);wait(55)
  def pasteToPage(text='',image=False):
   ed.evaluate("""(e,[value,image])=>{
     const clip=new DataTransfer()
     if(image)clip.items.add(new File([Uint8Array.from(atob(value),c=>c.charCodeAt(0))],'截图.png',{type:'image/png'}))
     else clip.setData('text/plain',value)
     e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clip,bubbles:true,composed:true,cancelable:true}))
    }""",[text,image]);wait()
  def note():return next(n for n in db() if n['kind']=='space')
  def saved():
   t.wait_for_function("""()=>document.querySelector('ysyx-margins').shadowRoot.querySelector('.write-status')?.textContent==='已保存'""")
  tap('留白');a.click(position={'x':26,'y':10});wait(450)
  assert ed.evaluate('e=>e===e.getRootNode().activeElement')
  initial=paper.bounding_box()['height']
  enter('看这条指令的 PC。');press('Enter');kb.type('```c');press('Enter')
  kb.type('int pc = 0x40; // test');wait(75)
  assert q('.write-code .hljs-number').inner_text()=='0x40'
  press('Control+Enter');enter('看看调用顺序。');saved()
  assert 'int pc = 0x40; // test' in note()['payload']['text']
  print('PASS new writing, C syntax, ctrl+enter and slash')
  press('Enter');enter('···sv');press('Enter');enter('logic [7:0] addr;')
  assert q('.write-code').count()==2 and q('.write-code select').last.input_value()=='sv'
  press('Enter');kb.type('```');press('Enter');enter('回到正文');saved()
  assert ed.locator('p').last.inner_text()=='回到正文',ed.inner_html()
  q('.write-code-head select').last.select_option('verilog');wait(170)
  assert q('.write-code-head select').last.input_value()=='verilog'
  q('.write-code-head').last.get_by_text('下方写字').click();wait(120)
  enter('第二个代码块后');press('Control+End')
  pic64="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
  pasteToPage(pic64,True);enter('图后第一行');saved()
  assert len(note()['assetIds'])==1 and q('.write-image img').evaluate('e=>e.naturalWidth')==1
  with t.expect_file_chooser() as choose:q('.write-tools .write-pic').click()
  choose.value.set_files({'name':'test.png','mimeType':'image/png','buffer':base64.b64decode(pic64)});wait(320)
  enter('第二张图后');saved()
  assert len(note()['assetIds'])==2 and ed.locator('p').last.inner_text()=='第二张图后'
  print('PASS Chinese fence, language switch, closing fence, clipboard and file insertion')
  press('Enter');pasteToPage('代码前\n\n```cpp\nstd::vector<int> data;\n```\n\n代码后');saved()
  assert q('.write-code').count()==3 and 'std::vector<int> data;' in note()['payload']['text']
  assert not q('.card').count()
  press('Control+End');press('Enter')
  pasteToPage('\n'.join('很长的正文 '+str(i) for i in range(110)))
  wait(650)
  assert paper.bounding_box()['height']>3000 and q('.paper-follow .fold-here').is_visible(),paper.bounding_box()
  enter('最后一行也要保存')
  q('.paper-tail .fold-here').click();wait(350)
  assert note()['layout']['collapsed'] and '最后一行也要保存' in note()['payload']['text']
  assert paper.bounding_box()['height']<70 and -1<=paper.bounding_box()['y']<700,paper.bounding_box()
  print('PASS growth and bottom folding, immediate save, viewport anchor')
  q('.paper-toggle').click();wait(380)
  assert q('.write-code').count()==3 and q('.write-image').count()==2
  t.reload();wait(520)
  assert q('.write-code').count()==3 and q('.write-image').count()==2
  ed.locator('p').last.click();press('Control+End')
  q('.paper-follow .fold-here').click();wait(380)
  assert note()['layout']['collapsed']
  q('.paper-toggle').click();wait(390)
  print('PASS reopen, reload and floating fold')
  with t.expect_download(timeout=8000) as pkg:kb.press('Alt+Shift+e')
  with zipfile.ZipFile(pkg.value.path()) as z:
   media=[x for x in z.namelist() if x.startswith('media/')]
   assert len(media)==2 and all(z.read(x)==base64.b64decode(pic64) for x in media)
   for name in ['notes.md','index.html']:
    data=z.read(name).decode()
    assert data.index('PC')<data.index('0x40')<data.index(media[0])<data.index('图后第一行')<data.index(media[1])<data.index('第二张图后')<data.index('最后一行也要保存')
    assert ('```c\nint pc' if name.endswith('md') else 'class="tok ') in data
  print('PASS export with syntax, source and ordered images')
  tap('模块')
  with t.expect_download() as backup:tap('导出备份')
  old=note()
  t.evaluate('localStorage.clear()');t.reload();wait(490);tap('模块')
  q('.panel input[type=file]').set_input_files(str(backup.value.path()));wait(700);tap('关闭');wait()
  assert old['assetIds']!=note()['assetIds'] and old['payload']==note()['payload']
  assert q('.write-image img').evaluate_all('nodes=>nodes.length===2&&nodes.every(n=>n.naturalWidth===1)')
  print('PASS backup import including remapped IDs')
  ed.locator('p').first.click();press('Control+a');press('Backspace');wait(640)
  assert paper.bounding_box()['height']<=initial+2 and not note()['assetIds'],paper.bounding_box()
  press('Control+z');wait(700)
  assert len(note()['assetIds'])==2 and '最后一行也要保存' in note()['payload']['text']
  press('Control+a');press('Backspace');enter('数据路径');press('Enter')
  q('.write-tools .write-add-code').click();wait(200);enter('addi a0, zero, 3');wait()
  assert q('.write-code .hljs-keyword').count()>=1
  press('Control+Enter');enter('下方继续')
  t.set_viewport_size({'width':390,'height':788});wait(400)
  assert paper.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),paper.bounding_box()
  q('.write-more').click();wait(250)
  high=paper.bounding_box()['height']
  paper.get_by_text('加高',exact=True).click();wait(300)
  assert paper.bounding_box()['height']>=high+155
  q('.trim-paper').click();wait(340)
  assert abs(high-paper.bounding_box()['height'])<5
  print('PASS delete, undo with images, RISC-V, 390px and fit height')
  assert not errors,errors
  exit()
 if os.getenv('ADDON48'):
  def total():return len([n for n in db() if n['kind']=='example'])
  tap('＋ 添加');q('.add-grid').get_by_text('练习',exact=True).click();wait()
  assert total()==1 and card('example').is_visible()
  assert q('.example-body').first.evaluate("e=>getComputedStyle(e).color")=='rgb(69, 105, 135)'
  tap('留白');a.click(position={'x':70,'y':10});wait(430)
  q('.paper').get_by_text('其他…',exact=True).click();wait()
  q('.panel').get_by_text('练习',exact=True).click();wait()
  assert total()==2
  assert any(n['layout'].get('layer',{}).get('id') for n in db() if n['kind']=='example')
  mark(False);q('.markMenu').get_by_text('其他…',exact=True).click();wait()
  q('.panel').get_by_text('练习',exact=True).click();wait()
  assert total()==3 and len(marks())==1
  mark(False);paste('? MMIO 练习')
  assert total()==4 and len(marks())==1
  mark_id=next(n['id'] for n in db() if n['kind']=='highlight')
  assert sum(mark_id in n['extensions'].get('relatedIds',[]) for n in db() if n['kind']=='example')==2
  assert any(n['payload']['text']=='MMIO 练习' for n in db() if n['kind']=='example')
  print('PASS single-file card from dock, inline overflow, selection overflow and clipboard, one source')
  toggle('练习卡');tap('关闭')
  assert total()==4 and not q('.example-body').count()
  tap('＋ 添加');assert not q('.add-grid').get_by_text('练习',exact=True).count()
  t.keyboard.press('Escape');wait()
  toggle('练习卡');tap('关闭')
  assert q('.example-body').count()==4 and not errors,errors
  print('PASS remove and re-enable module without record loss or duplicate controls')
  exit()
 if os.getenv('WSMEDIA55'):
  tap('更多');tap('显示设置');q('.display-tabs').get_by_text('工作区',exact=True).click()
  q('[aria-label="页面布局"]').select_option('both');wait(440);tap('关闭')
  def clickbar(s):q('.ws-bar').get_by_text(s,exact=True).click();wait(380)
  t.mouse.dblclick(157,360);wait();q('.note-input').fill('左边的笔记');tap('完成')
  note=card('text')
  assert note.bounding_box()['x']<400
  clip=base64.b64encode(a.screenshot()).decode()
  t.mouse.move(1640,390);paste(clip,True);wait()
  img=card('image')
  assert img.bounding_box()['x']>1310
  q('.ws-group[data-side=left] .ws-add').click();q('.ws-create').get_by_text('手写').click();wait(300)
  t.mouse.move(180,560);t.mouse.down();t.mouse.move(320,626,steps=9);t.mouse.up()
  tap('完成手绘');wait(400)
  ink=card('ink');assert ink.is_visible() and ink.bounding_box()['x']<400
  clickbar('收起左栏');assert not note.is_visible() and not ink.is_visible() and img.is_visible()
  tap('索引');q('.panel .name').filter(has_text='左边的笔记').click();wait(410)
  assert ink.is_visible() and note.is_visible()
  print('PASS writing and drawing at left, image paste at right, index reveals the correct lane')
  mark(False);tap('＋ 添加');q('.add-grid').get_by_text('代码',exact=True).click();wait()
  q('.sourceEdit').fill('int exec_once(void);');tap('完成');wait()
  code=card('code')
  assert code.locator('.rel-mini').inner_text()=='MMIO · 1'
  assert code.bounding_box()['x']>1310
  tap('留白');a.click(position={'x':26,'y':10});wait(450)
  q('.paper-title').click();q('.title-input .write-line-body').fill('如何用普通访存指令访问设备？');q('.title-input .write-line-body').press('Enter');wait()
  q('.paper').get_by_text('＋文字').click();q('.note-input').fill('写进正文');tap('完成');wait()
  clickbar('专注阅读')
  assert q('.in-region .content').is_visible() and q('.paper-title').is_visible()
  assert not ink.is_visible() and not img.is_visible() and not code.is_visible()
  clickbar('恢复布局')
  assert code.is_visible() and ink.is_visible()
  print('PASS linked code, middle question and answer remain available in focus mode')
  tap('隐藏');assert not q('.ws-bar').is_visible() and not t.locator('[data-ys-reader]').count()
  tap('显示');wait();assert q('.ws-bar').is_visible()
  toggle('左右留白');assert not q('.ws-bar').count() and not t.locator('[data-ys-reader]').count()
  toggle('左右留白');tap('关闭');wait()
  assert q('.ws-bar').count()==1 and q('.ws-lane').count()==2 and not errors,errors
  print('PASS hide, show, workspace module stop, restart and cleanup')
  raise SystemExit
 if os.getenv('WS55'):
  t.set_viewport_size({'width':1440,'height':920});wait(550)
  root=t.locator('main .theme-default-content,main .vp-doc,article,main:not(:has(.theme-default-content,.vp-doc))').first
  def coords(el):
   r=el.bounding_box()
   return [round(r['x']+t.evaluate('scrollX')),round(r['width'])]
  def mode(key,narrow=None):
   tap('更多');tap('左右留白')
   if narrow:q('.display-ui [aria-label="窄屏或竖屏"]').select_option(narrow);wait(200)
   q('.display-ui [aria-label="页面布局"]').select_option(key);wait(310)
   tap('关闭');wait(240)
  def lane(side):return q('.ws-lane[data-side="'+side+'"]')
  def group(side):return q('.ws-group[data-side="'+side+'"]')
  def action(name):q('.ws-bar').get_by_text(name,exact=True).click();wait(370)
  def add(side,name):
   group(side).locator('.ws-add').click();wait(100)
   q('.ws-create').get_by_text(name,exact=True).click();wait()
  def snap(name):
   if os.getenv('CHECK_UI'):t.screenshot(path='/tmp/ws55'+name+'.png')
  original=coords(root)
  assert not q('.ws-bar').is_visible()
  mode('both');snap('start')
  print('geo',original,coords(root),coords(lane('left')),coords(lane('right')))
  assert coords(root)==[350,740] and coords(lane('left'))==[0,350] and coords(lane('right'))==[1090,350]
  add('left','＋文字');t.keyboard.insert_text('为什么 logbuf 能写入上万条指令？');wait(540)
  add('right','＋代码')
  t.keyboard.insert_text('char logbuf[128];\nif (show_title) {\n  printf("%s\\n", text);\n}');wait(540)
  note=card('text');code=card('code')
  assert '为什么 logbuf' in note.inner_text() and 'printf' in code.locator('.write-code code').inner_text()
  snap('cards')
  print('cards',coords(note),coords(code))
  assert coords(note)[0]+coords(note)[1]<350 and coords(code)[0]>1090
  initial=(coords(note),coords(code));records=db()
  action('收起左栏')
  assert not note.is_visible() and code.is_visible()
  action('展开左栏')
  assert note.is_visible() and initial==(coords(note),coords(code)) and records==db()
  action('专注阅读')
  assert not note.is_visible() and not code.is_visible()
  action('恢复布局')
  assert initial==(coords(note),coords(code)) and records==db()
  print('PASS independent margin creation, collapse and focus return')
  handle=lane('right').locator('.ws-handle')
  drag(handle,-110,0);wait()
  print('resized',coords(lane('right')),coords(root),coords(code))
  assert coords(lane('right'))[1]==460 and coords(code)[1]==initial[1][1]+110
  if os.getenv('TOUCH52'):
   h=handle.bounding_box()
   for _ in range(2):t.touchscreen.tap(h['x']+h['width']/2,450)
  else:handle.dblclick()
  wait(450)
  assert coords(code)==initial[1] and records==db(),coords(code)
  drag(lane('left').locator('.ws-handle'),60,0);wait()
  assert coords(lane('left'))[1]==410
  action('收起左栏');action('展开左栏')
  assert coords(lane('left'))[1]==410 and records==db()
  t.reload();wait(750)
  assert coords(lane('left'))[1]==410 and note.is_visible()
  lane('left').locator('.ws-handle').dblclick();wait(400)
  assert coords(lane('left'))[1]==350
  print('PASS temporary code expansion, two-way resizing, reload and double click')
  mode('left');assert note.is_visible() and not code.is_visible() and coords(root)[0]>300
  mode('right');assert not note.is_visible() and code.is_visible() and coords(root)[0]<300
  mode('focus');assert not note.is_visible() and not code.is_visible()
  action('恢复布局');assert code.is_visible() and not note.is_visible()
  mode('both')
  print('PASS left / right / both / focus settings')
  t.set_viewport_size({'width':820,'height':1140});wait(550);snap('portrait')
  assert not note.is_visible() and code.is_visible()
  action('展开左栏');assert note.is_visible() and not code.is_visible()
  mode('both','pan')
  assert note.is_visible() and code.is_visible() and coords(root)[1]>=560
  assert t.evaluate('document.documentElement.scrollWidth>innerWidth')
  group('left').locator('.ws-look').click();wait()
  assert t.evaluate('scrollX')<2
  group('right').locator('.ws-look').click();wait()
  print('scroll',t.evaluate('[scrollX,innerWidth,document.documentElement.scrollWidth]'))
  assert t.evaluate('scrollX')>100
  assert code.bounding_box()['x']>0 and code.bounding_box()['x']+code.bounding_box()['width']<=820
  action('正文')
  t.set_viewport_size({'width':390,'height':844});wait(550);snap('phone')
  assert q('.ws-bar').evaluate('e=>e.scrollWidth<=e.clientWidth')
  t.set_viewport_size({'width':1440,'height':920});wait(580)
  assert initial==(coords(note),coords(code)) and records==db()
  print('PASS portrait switch, minimum width, horizontal pan and desktop return')
  mode('original','auto')
  assert not q('.ws-bar').is_visible() and coords(root)==original
  assert not t.locator('[data-ys-reader]').count() and not errors,errors
  print('PASS original article and directory restored')
  raise SystemExit
 if os.getenv('TITLE54'):
  tap('留白');a.click(position={'x':26,'y':10});wait(420)
  paper=q('.paper').first
  title=paper.locator('.paper-title')
  rename=paper.locator('.paper-rename')
  field=q('.title-input .write-line-body')
  question='为什么 128 字节的 logbuf 能记录上万条指令？'
  def data():return next(n for n in db() if n['kind']=='space')
  def edit(value,button=False):
   rename.click();field.fill(value)
   if button:q('.title-commands .primary').click()
   else:field.press('Enter')
   wait(330)
  def action(label):paper.get_by_text(label,exact=True).click();wait()
  action('＋代码')
  q('.sourceEdit').fill('char logbuf[128];');tap('完成');wait()
  child=next(n for n in db() if n['kind']=='code')
  title.click();field.fill('  '+question+'  ')
  field.evaluate("""e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}))""")
  assert field.is_visible()
  field.press('Enter');wait()
  assert data()['summary']==question and title.inner_text()==question
  action('加高');assert data()['payload']=={'title':question,'height':500},data()['payload']
  action('缩短');assert data()['payload']=={'title':question,'height':340}
  assert not paper.evaluate('p=>p.scrollWidth>p.clientWidth')
  if os.getenv('CHECK_UI'):paper.screenshot(path='/tmp/open54.png')
  title.click();wait()
  assert title.get_attribute('aria-expanded')=='false' and not card('code').is_visible()
  assert not paper.get_by_text('加高').is_visible()
  if os.getenv('CHECK_UI'):paper.screenshot(path='/tmp/close54.png')
  rename.click();field.fill('不保存');field.press('Escape');wait()
  assert not field.count() and title.inner_text()==question
  edit('什么叫指令踪迹？',True)
  assert not card('code').is_visible() and title.inner_text()=='什么叫指令踪迹？'
  tap('↶');wait()
  assert title.inner_text()==question and not card('code').is_visible()
  print('PASS rename, IME, resize, fold, cancellation, rename while folded and undo')
  t.reload();wait(610);tap('索引')
  q('.panel input[type=search]').fill('logbuf 能记录')
  q('.panel .name').filter(has_text=question).click();wait()
  assert title.inner_text()==question and title.get_attribute('aria-expanded')=='false'
  title.click();wait()
  assert card('code').is_visible() and next(n for n in db() if n['kind']=='code')==child
  title.click();wait()
  long='为什么 '+('render_page_header_'*6)+' 在这里调用？'
  edit(long)
  t.set_viewport_size({'width':390,'height':880});wait(480)
  assert title.inner_text()==long and title.bounding_box()['height']>45
  assert paper.evaluate('e=>e.scrollWidth<=e.clientWidth && e.querySelector(".paper-bar").offsetHeight<=e.clientHeight')
  if os.getenv('CHECK_UI'):paper.screenshot(path='/tmp/narrow54.png')
  t.set_viewport_size({'width':1890,'height':960});wait(440)
  edit('  ');assert title.inner_text()=='留白' and 'title' not in data()['payload']
  edit(question)
  print('PASS index jumps without revealing answer, unchanged child, narrow wrapping and reset')
  tap('模块')
  with t.expect_download() as file:tap('导出备份')
  t.evaluate('localStorage.clear()');t.reload();wait(550);tap('模块')
  q('.panel input[type=file]').set_input_files(str(file.value.path()));wait(670);tap('关闭')
  assert title.inner_text()==question and title.get_attribute('aria-expanded')=='false'
  title.click();wait();assert card('code').locator('.src').text_content()=='char logbuf[128];'
  assert not errors,errors
  print('PASS restore question, disclosure and code from backup')
  raise SystemExit
 if os.getenv('RICH58'):
  import zipfile
  pic=a.screenshot()
  name='函数放在不同文件中，如何让其他文件调用写入指令环形缓冲区的函数？'
  tap('＋ 添加');q('.add-grid').get_by_text('文字',exact=True).click();wait()
  note=card('text');area=note.locator('.note-input');title=note.locator('.note-title');head=note.locator('.card-title')
  def press(node):
   if os.getenv('TOUCH52'):node.tap()
   else:node.click()
   wait(95)
  def value():return next(n for n in db() if n['kind']=='text')
  assert not title.is_visible()
  area.fill('图前思路图后结论')
  press(note.locator('.note-bookmark'));assert title.is_visible()
  title.fill(name);title.press('Enter');assert area.evaluate("e=>e.getRootNode().activeElement===e")
  area.evaluate('e=>e.setSelectionRange(4,4)')
  with t.expect_file_chooser() as pick:press(note.locator('.note-picture'))
  pick.value.set_files({'name':'调用链.png','mimeType':'image/png','buffer':pic});wait(450)
  assert area.count()==2
  assert area.first.input_value()=='图前思路' and area.last.input_value()=='图后结论'
  area.last.press('End')
  area.last.evaluate("""(e,b64)=>{const data=new DataTransfer();data.items.add(new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],'测试.png',{type:'image/png'}));e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,composed:true,bubbles:true,cancelable:true}))}""",base64.b64encode(pic).decode())
  wait(260)
  assert area.count()==3
  area.last.fill('自己的思考')
  area.last.evaluate('e=>e.select()');press(note.locator('.note-bold'))
  assert area.last.input_value()=='**自己的思考**'
  wait(690)
  rec=value();assert len(rec['assetIds'])==2 and rec['summary']==name
  if os.getenv('CHECK_UI'):note.screenshot(path='/tmp/editor58.png')
  print('PASS cursor insertion, paste, toolbar styles and autosave')
  title.fill(name+'A');card_tools(note).locator('.fold-btn').click();wait(330)
  assert note.locator('.pill').inner_text()==name+'A'
  assert note.locator('.pill svg').count()==1 and note.locator('img').count()==0
  assert head.evaluate('e=>e.scrollWidth<=e.clientWidth')
  t.reload();wait(570)
  assert head.inner_text()==name+'A'
  if os.getenv('CHECK_UI'):note.screenshot(path='/tmp/fold58.png')
  press(head);wait(240)
  def checkImages():
   assert note.locator('.content img').count()==2
   assert note.locator('.content img').evaluate_all('all=>all.every(i=>i.complete&&i.naturalWidth>0)')
   assert note.locator('.content').evaluate('e=>[...e.children].map(n=>n.querySelector("img")?.alt||n.textContent)')==['图前思路','调用链.png','图后结论','测试.png','自己的思考']
  checkImages()
  if os.getenv('CHECK_UI'):note.screenshot(path='/tmp/read58.png')
  print('PASS title, marker and pending edits survive fold and reload')
  press(head);assert title.evaluate('e=>e.getRootNode().activeElement===e')
  title.fill(name);title.press('Control+Enter');wait(320)
  assert head.inner_text()==name and rec['assetIds']==value()['assetIds']
  tap('索引')
  for query in ['环形缓冲区','图后结论']:
   q('.panel input[type=search]').fill(query);wait(65)
   assert q('.panel .name').inner_text()==name
  tap('关闭')
  with t.expect_download(timeout=7500) as pkg:t.keyboard.press('Alt+Shift+e')
  with zipfile.ZipFile(pkg.value.path()) as z:
   files=[x for x in z.namelist() if x.startswith('media/')]
   assert len(files)==2 and all(z.read(x)==pic for x in files)
   for path in ['notes.md','index.html']:
    text=z.read(path).decode()
    assert text.index(name)<text.index('图前思路')<text.index(files[0])<text.index('图后结论')<text.index(files[1])<text.index('自己的思考')
  print('PASS search by title and body, ordered daily export, original image bytes')
  tap('模块')
  with t.expect_download() as backup:tap('导出备份')
  t.evaluate('localStorage.clear()');t.reload();wait(490);tap('模块')
  q('.panel input[type=file]').set_input_files(str(backup.value.path()));wait(620);tap('关闭');wait()
  checkImages()
  assert rec['assetIds']!=value()['assetIds'] and head.inner_text()==name
  press(head);title.fill('   ');title.press('Enter')
  press(note.locator('.remove-picture').first)
  assert area.first.input_value()=='图前思路图后结论'
  press(note.locator('.remove-picture').first);tap('完成');wait(290)
  assert not head.count() and len(value()['assetIds'])==0 and value()['summary'].startswith('图前思路')
  note.hover();note.locator('.fold-btn').click();wait()
  assert note.locator('.pill').inner_text().startswith('图前思路') and not note.locator('.card-title').count()
  print('PASS backup remapping, clear title and images, fallback to excerpt')
  press(note.locator('.pill'));press(note.locator('.content'))
  press(note.locator('.note-bookmark'));title.fill('只有标题也可以吗？');title.press('Enter')
  area.fill('');tap('完成');wait()
  assert head.inner_text()=='只有标题也可以吗？'
  tap('＋ 添加');q('.add-grid').get_by_text('文字',exact=True).click();wait()
  fresh=q('.card:has(.note-input)')
  fresh.locator('.note-input').fill('删除图片后仍能保存')
  with t.expect_file_chooser() as pick:press(fresh.locator('.note-picture'))
  pick.value.set_files({'name':'one.png','mimeType':'image/png','buffer':pic});wait(820)
  press(fresh.locator('.remove-picture'));tap('完成');wait()
  assert not q('.note-input').count()
  assert any(n['payload'].get('text')=='删除图片后仍能保存' and not n['assetIds'] for n in db())
  print('PASS title-only note and removal after first autosave')
  assert not errors,errors
  raise SystemExit
 def paper_settings(**edits):
  tap('更多');tap('显示设置');q('.display-tabs').get_by_text('留白',exact=True).click()
  for name,value in edits.items():
   field=setting(name)
   field.select_option(value);wait(130)
   assert field.input_value()==value
  tap('关闭');wait()
 # These scenarios exercise free placement at the cards' intrinsic widths.
 if any(os.getenv(k) for k in ('PAIR51','PAPER','LAYOUT50','FOLD49')):
  paper_settings(新卡默认宽度='original')
 if os.getenv('SLASH591'):
  # Mimic a host-page document search handler that sees the shadow host as the target.
  t.evaluate("""() => {
    window.searchHits = []
    window.addEventListener('keydown', e => {
      if(e.key !== '/' || e.target.matches('input,textarea,select') || e.target.isContentEditable) return
      window.searchHits.push(e.target.localName)
      e.preventDefault()
    })
  }""")
  def hits():return t.evaluate('window.searchHits')
  def pagekey(key='/'):
   t.evaluate('document.activeElement?.blur()');t.keyboard.press(key);wait(100)
  def typecheck(field,line):
   field.click();t.keyboard.type(line,delay=12)
   assert field.input_value()==line,(field.input_value(),hits())
   assert field.evaluate('e=>e.getRootNode().activeElement===e')
  tap('留白');a.click(position={'x':26,'y':10});wait(420)
  paper=q('.paper').first
  paper.get_by_text('＋代码',exact=True).click();wait()
  inp=card('code').locator('.sourceEdit')
  line='int n = 16 / 2; // src/cpu/cpu-exec.c'
  typecheck(inp,line);inp.press('NumpadDivide')
  assert inp.input_value()==line+'/' and hits()==[],(inp.input_value(),hits())
  inp.press('Control+Enter');wait(420)
  assert next(n for n in db() if n['kind']=='code')['payload']['text']==line+'/'
  print('PASS code slash, comments, keypad divide, focus and Ctrl+Enter save')
  paper.get_by_text('＋文字',exact=True).click();wait()
  note=card('text');area=note.locator('.note-input')
  typecheck(area,'/home/student/demo/')
  note.locator('.note-bookmark').click()
  title=note.locator('.note-title');typecheck(title,'I/O');title.press('Enter');area.press('Control+Enter');wait(420)
  paper.locator('.paper-title').click()
  field=q('.title-input .write-line-body');typecheck(field,'NPC/NEMU');field.press('Enter');wait(350)
  assert hits()==[],hits()
  print('PASS text, title and paper rename')
  pagekey();assert len(hits())==1,hits()
  pagekey('Alt+/');assert len(hits())==1,hits()
  typecheck(q('.panel input').first,'a/b')
  t.keyboard.press('Escape');wait()
  assert len(hits())==1,hits()
  print('PASS native search outside editors, Alt+/ and command filter')
  def setSearch(value):
   tap('更多');tap('显示设置');q('.display-tabs').get_by_text('工作区',exact=True).click()
   q('.display-ui [aria-label="讲义 / 搜索"]').select_option(value);wait();tap('关闭')
  setSearch('off');pagekey();assert len(hits())==1,hits()
  t.reload();wait(500)
  t.evaluate("""() => {window.searchHits=[];window.addEventListener('keydown', e=>{if(e.key==='/')window.searchHits.push(e.target.localName)})}""")
  pagekey();assert hits()==[],hits()
  setSearch('page');pagekey()
  assert len(hits())==1 and not errors,(hits(),errors)
  print('PASS page shortcut opt-out, reload and restore')
  exit()
 if os.getenv('MOVE59'):
  paper_settings(单词卡宽度='wide')
  tap('留白');a.click(position={'x':26,'y':10});wait(450)
  paper=q('.paper').first
  mark(False);tap('＋单词');wait()
  word=card('vocabulary');word.hover();card_tools(word).get_by_text('设置',exact=True).click();wait()
  tap('移入留白')
  paper.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");wait()
  r=paper.bounding_box();t.mouse.click(r['x']+200,r['y']+180);wait(480)
  assert abs(word.bounding_box()['width']-(r['width']-24)*.75)<1,(word.bounding_box(),r)
  assert not errors,errors
  print('PASS word moved to paper uses the registered preference')
  exit()
 if os.getenv('WIDTH59'):
  clip=a.screenshot()
  tap('留白');a.click(position={'x':26,'y':10});wait(450)
  paper=q('.paper').first
  def add(label,body):
   button=paper.get_by_text('＋'+label,exact=True)
   if os.getenv('TOUCH52'):button.tap()
   else:button.click()
   wait();q('textarea').fill(body);tap('完成');wait()
  def check(node,factor=1):
   r=node.bounding_box();z=paper.bounding_box()
   assert abs(r['width']-(z['width']-24)*factor)<1 and r['x']>=z['x']+11 and r['x']+r['width']<=z['x']+z['width']-11,(r,z)
   return r
  def verify():
   rows=[check(card(k)) for k in ('text','code','image')]
   for u,v in zip(rows,rows[1:]):assert u['y']+u['height']<v['y'],rows
  def mode(label):
   paper.locator('.paper-layout').click();wait(100);q('.panel').get_by_text(label,exact=True).click();wait(350)
  add('文字','查找思路');add('代码','int exec_once;')
  with t.expect_file_chooser() as pick:paper.get_by_text('＋图片',exact=True).click()
  pick.value.set_files({'name':'x.png','mimeType':'image/png','buffer':clip});wait(500)
  verify();t.reload();wait(480);verify()
  t.set_viewport_size({'width':490,'height':820});wait(500);verify()
  t.set_viewport_size({'width':1890,'height':960});wait(500);verify()
  print('PASS full width and vertical spacing for text, code and image across reload and resize')
  paper_settings(新卡默认宽度='original',文字卡宽度='wide')
  add('文字','单独设宽');add('代码','int custom;')
  note=q('.card[data-kind=text]').nth(1);code=q('.card[data-kind=code]').nth(1)
  verify();check(note,0.75);assert abs(code.bounding_box()['width']-370)<1
  mode('单列铺满');check(note);check(code);verify()
  t.reload();wait(500);check(note);check(code)
  mode('恢复原布局');check(note,0.75);assert abs(code.bounding_box()['width']-370)<1
  print('PASS override, legacy width, reversible stack')
  note.hover();card_tools(note).get_by_text('设置',exact=True).click();wait()
  q('select[aria-label="留白宽度"]').select_option('full');wait(460);r=check(note)
  note.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");wait();note.hover()
  drag(note.locator('.se'),-65,0);wait()
  assert abs(note.bounding_box()['width']-r['width']+65)<2,note.bounding_box()
  t.reload();wait(550);assert abs(note.bounding_box()['width']-r['width']+65)<2
  assert not errors,errors
  print('PASS per-card override and manual width persistence')
  exit()
 if os.getenv('FOLLOW57'):
  clip=a.screenshot()
  tap('留白');a.click(position={'x':26,'y':10});wait(430)
  paper=q('.paper').first
  bar=q('.paper-follow')
  def scroll(d):
   paper.evaluate("(n,d)=>scrollBy({top:n.getBoundingClientRect().top+d,behavior:'instant'})",d);wait(250)
  def quick(label):
   b=bar.get_by_text(label,exact=True)
   if os.getenv('TOUCH52'):b.tap()
   else:b.click()
   wait()
  def setting(label,value,tab='留白'):
   tap('更多');tap('显示设置');q('.display-tabs').get_by_text(tab,exact=True).click()
   q('[aria-label="'+label+'"]').select_option(value);wait();tap('关闭');wait()
  def pos(node):return node.bounding_box()['y']
  def grow():
   for _ in range(12):
    paper.get_by_text('加高',exact=True).click()
    wait(80)
   wait()
  def inpaper(kind):
   return [n for n in db() if n['kind']==kind and n['layout'].get('layer',{}).get('id')==paper.get_attribute('data-id')]
  assert not bar.count()
  grow();scroll(-180);assert not bar.count()
  assert paper.bounding_box()['height']>1940
  scroll(990)
  assert bar.is_visible()
  print('paper / tools',paper.bounding_box(),bar.bounding_box())
  assert bar.get_attribute('data-id')==paper.get_attribute('data-id')
  before=t.evaluate('scrollY')
  quick('文字')
  inp=q('.note-input');assert 135<pos(inp)<670 and abs(t.evaluate('scrollY')-before)<3
  inp.fill('为什么只需要 16 条指令？');tap('完成')
  assert inpaper('text')[0]['layout']['layer']['y']>1200
  print('PASS visible starting point with no scroll back, new text persists')
  quick('代码');assert 135<pos(q('.sourceEdit'))<780
  q('.sourceEdit').fill('char history_rows[16][128];');wait(130);assert q('.is-painted').count()==1
  tap('完成');assert inpaper('code')[0]['layout']['layer']['y']>1200
  print('PASS live code in same paper')
  scroll(1660);height=paper.bounding_box()['height'];quick('加高');assert paper.bounding_box()['height']>=height+159
  with t.expect_file_chooser() as pending:quick('图片')
  pending.value.set_files({'name':'history_rows.png','mimeType':'image/png','buffer':clip});wait(450)
  assert inpaper('image')[0]['layout']['layer']['y']>1850
  quick('手写');assert q('.sheet').is_visible() and q('.palette').get_by_text('留白手写').is_visible()
  xx=paper.bounding_box()['x']+385
  t.mouse.move(xx,290);t.mouse.down();t.mouse.move(xx+122,340,steps=8);t.mouse.up()
  tap('完成手绘');wait(350)
  assert len(inpaper('ink'))==1
  print('PASS grow, image picker and handwriting tool')
  scroll(1234);quick('›');assert not bar.locator('.paper-quick').is_visible();quick('＋')
  assert bar.locator('.paper-quick').is_visible()
  scroll(round(paper.bounding_box()['height'])+55);assert not bar.count()
  scroll(1250);assert bar.is_visible()
  setting('长留白快捷栏','off');assert not bar.count()
  setting('长留白快捷栏','compact');assert not bar.locator('.paper-quick').is_visible();quick('＋')
  setting('长留白快捷栏','show')
  print('PASS collapse, leave, reenter, compact and off preferences')
  setting('页面布局','both','工作区');scroll(1020)
  assert pos(bar)>=pos(q('.ws-bar'))+q('.ws-bar').bounding_box()['height']
  t.set_viewport_size({'width':390,'height':850});wait(470)
  paper.evaluate('n=>n.scrollIntoView({block:"center", inline:"center",behavior:"instant"})');wait()
  print('narrow',bar.bounding_box())
  assert bar.is_visible() and bar.evaluate("e=>e.getBoundingClientRect().left>=0 && e.getBoundingClientRect().right<=innerWidth")
  scroll(-190);assert not bar.count()
  paper.locator('.paper-toggle').click();wait()
  assert not bar.count()
  assert not errors,errors
  print('PASS header clearance, narrow workspace and folding')
  raise SystemExit
 if os.getenv('LIVE56'):
  mark(False);tap('＋代码')
  code=card('code');inp=code.locator('.sourceEdit');paint=code.locator('.entry-source');nums=code.locator('.entry-gutter .nums')
  src=r'''static void display_summary(const char *text) {
#ifdef CONFIG_SCREEN
  if (show_title) { printf("%s\n", text); }
#endif
}'''
  def check(z=code):
   wait(115)
   assert z.locator('.entry-stage.is-painted').count()==1
   value=z.locator('.sourceEdit').input_value()
   assert z.locator('.entry-source').text_content()==value
   assert z.locator('.entry-gutter .nums').text_content().splitlines()==[str(n+1) for n in range(1+value.count('\n'))]
  inp.fill(src);check()
  assert paint.locator('.tok.keyword').count() and paint.locator('.tok.string').count()
  print('language',code.locator('option').first.text_content())
  assert code.locator('option').first.text_content()=='自动 · C'
  if os.getenv('CHECK_UI'):
   code.evaluate('e=>e.style.width="610px"');wait()
   code.screenshot(path='/tmp/live56.png')
  if os.getenv('TOUCH52'):inp.tap()
  inp.press('Control+End');inp.press('Enter');check()
  t.keyboard.insert_text('// 判断是否记录当前指令');check()
  assert paint.locator('.tok.comment').last.text_content()=='// 判断是否记录当前指令'
  inp.press('Control+z');check()
  assert inp.input_value()==src+'\n'
  inp.press('Tab');check()
  assert inp.input_value().endswith('\n\t')
  inp.evaluate("e=>e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}))");wait(60)
  assert code.locator('.is-painted').count()==0
  inp.evaluate("e=>e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}))");check()
  print('PASS live auto C, final newline, Tab, composition events')
  inp.fill('\n'.join('int value_'+str(i)+' = '+str(i)+'; // '+'abc'*32 for i in range(100)));wait();check()
  inp.evaluate('e=>e.scrollTo(110,320)');wait(100)
  dims=inp.evaluate("""e=>{
   const p=e.parentElement.querySelector('.entry-source'), n=e.closest('.code-entry').querySelector('.nums')
   const a=e.getBoundingClientRect(), b=p.getBoundingClientRect(), c=n.getBoundingClientRect()
   return [e.scrollLeft,e.scrollTop,b.x-a.x,b.y-a.y,c.y-b.y,b.height,e.scrollHeight,getComputedStyle(e).lineHeight,getComputedStyle(p).lineHeight]
  }""")
  print('scroll geometry',dims)
  assert dims[0]>0 and dims[1]>0 and abs(dims[0]+dims[2])<1 and abs(dims[1]+dims[3])<1 and abs(dims[4])<1
  assert abs(dims[5]-dims[6])<1 and dims[7]==dims[8]
  print('PASS both axes and 100 lines alignment')
  sel=code.locator('select')
  sel.select_option('plain');wait(110);assert code.locator('.is-painted').count()==0
  sel.select_option('sv');inp.fill("always_ff @(posedge clk) q <= 1'b1;");check()
  assert paint.locator('.tok.keyword').count()
  sel.select_option('c');inp.evaluate('''e=>{e.value=("int i; //"+"x".repeat(156)+String.fromCharCode(10)).repeat(500);e.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertFromPaste"}))}''');wait()
  assert not code.locator('.is-painted').count() and nums.text_content().endswith('501')
  inp.fill(src);check();inp.press('Control+Enter');wait()
  assert code.locator('.src').text_content()==src
  print('PASS plain, SV, large fallback and reader')
  for mode in ['lines','off','live']:
   tap('更多');tap('显示设置');q('.display-tabs').get_by_text('代码',exact=True).click()
   q('[aria-label="编辑时预览"]').select_option(mode);wait();tap('关闭')
   if mode=='live':break
   code.locator('[aria-label="编辑代码"]').click();wait()
   assert not code.locator('.is-painted').count() and nums.count()==int(mode=='lines')
   tap('完成');wait()
  print('PASS preview settings')
  card_tools(code).locator('.focus-open').click();wait()
  dlg=q('.focus-window');dlg.locator('.src').click();check(dlg)
  dlg.get_by_text('返回原位').click();wait()
  assert not errors,errors
  print('PASS live focus')
  raise SystemExit
 if os.getenv('CODE53'):
  mark(False);tap('＋代码')
  code=card('code');inp=code.locator('.sourceEdit');tools=code.locator('.tools')
  source='#ifdef CONFIG_SCREEN\n  char title[80];\n  int n = snprintf(title, sizeof(title), "Page %d", page);\n  int remaining = total - page;\n#endif'
  def fits():
   return code.evaluate("""box=>{
    const bar=box.querySelector('.code-bar'), b=bar.getBoundingClientRect()
    const rs=[...bar.querySelectorAll('.language,button')].map(n=>n.getBoundingClientRect())
    return b.height<=46 && rs.every((r,i)=>r.width>=12 && r.top>=b.top && r.bottom<=b.bottom &&
      r.left>=b.left && r.right<=b.right && (!i || r.left>=rs[i-1].right-.1))
   }""")
  inp.fill(source);wait(720)
  assert code.locator('.save-state').inner_text()=='已保存'
  def resize(w):
   code.evaluate('(e,w)=>e.style.width=w+"px"',w);wait(65)
   assert fits(),(w,code.locator(".code-bar").evaluate("e=>[...e.querySelectorAll('.language,button')].map(n=>[n.title,n.offsetWidth])"))
  for w in [160,200,285,370]:resize(w)
  tap('完成');wait()
  assert not tools.is_visible()
  for w in [370,340,285,266,200,196,160]:resize(w)
  assert code.locator('.src').text_content()==source
  assert code.locator('pre').evaluate("""e=>{
    const gutter=()=>e.querySelector('.nums').getBoundingClientRect().left
    const x=gutter();e.scrollLeft=80
    return e.scrollLeft>0&&Math.abs(gutter()-x)<1
  }""")
  print('PASS single row and sticky line numbers from 160 to 370px')
  code.locator('[aria-label="复制代码"]').click();assert t.evaluate('copied')==source
  more=code.locator('.card-more')
  card_tools(code);assert tools.is_visible()
  more.press('Escape');wait(80);assert not tools.is_visible()
  for k in ['makefile','sv','bash','python','plain','cpp','verilog','riscv','auto','c']:
   code.locator('select').select_option(k);wait()
   resize(160);assert code.locator('select').input_value()==k
  print('PASS original clipboard text, actions, language labels')
  resize(285)
  code.locator('[aria-label="编辑代码"]').click();wait()
  assert inp.input_value()==source
  inp.fill(source+'\n// end')
  card_tools(code).locator('.fold-btn').click();wait(500)
  assert code.locator('.pill').is_visible()
  code.locator('.pill').click();wait()
  assert code.locator('.src').text_content()==source+'\n// end'
  assert not errors,errors
  print('PASS fold while editing and restore')
  raise SystemExit
 if os.getenv('EDITOR52'):
  tap('＋ 添加');q('.add-grid').get_by_text('文字',exact=True).click();wait()
  note=card('text');inp=note.locator('.note-input');bar=note.locator('.note-format')
  tools=note.locator('.tools');status=note.locator('.save-state')
  assert not tools.is_visible() and inp.is_visible() and status.inner_text()=='自动保存'
  def measure():
   return note.evaluate("""e=>{
     const rect=s=>e.querySelector(s).getBoundingClientRect()
     const buttons=[...e.querySelectorAll('.note-format button')].map(b=>b.getBoundingClientRect())
     const box=e.getBoundingClientRect(), status=rect('.save-state'), bar=rect('.format')
     return [bar.height, buttons.every(r=>r.top>=bar.top&&r.bottom<=bar.bottom&&r.left>=box.left&&r.right<=box.right),status.left>=rect('.tail-move').right-1 && status.right<=box.right-41,status.bottom<=box.bottom && status.top>=rect('.card-foot').top-1]
    }""")
  initial=measure()
  assert all(initial),initial
  more=note.locator('.note-more')
  more.click();wait(50)
  assert tools.is_visible() and not tools.locator('.card-edit').is_visible() and tools.locator('.fold-btn').is_visible()
  more.press('Escape');wait(70)
  assert not tools.is_visible() and inp.is_visible()
  print('PASS one integrated toolbar, save row, hidden tools, keyboard dismissal')
  inp.fill('检查 logbuf');inp.evaluate('e=>e.setSelectionRange(3,9)')
  for kind,mark in [('highlight','=='),('code','`'),('bold','**')]:
   tool=bar.locator('.note-'+kind)
   tool.click()
   assert inp.input_value()=='检查 '+mark+'logbuf'+mark and tool.get_attribute('aria-pressed')=='true'
   tool.click()
   assert inp.input_value()=='检查 logbuf' and tool.get_attribute('aria-pressed')=='false'
  inp.press('Control+b')
  assert inp.input_value()=='检查 **logbuf**'
  wait(650)
  assert status.inner_text()=='已保存' and db()[-1]['payload']['text']==inp.input_value()
  print('PASS reversible formats, shortcut, selection retention and autosave')
  for width in [230,180,145,260]:
   note.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");note.hover()
   drag(note.locator('.se'),width-note.bounding_box()['width'],0)
   layout=measure()
   assert abs(note.bounding_box()['width']-width)<1 and layout==initial,(width,layout,initial)
  print('PASS fixed toolbar height and no horizontal collisions through 145px')
  inp.fill('检查 **logbuf**，记录 ==PC== 和 `snpc`。')
  inp.press('Control+Enter');wait(350)
  assert note.locator('.content b').inner_text()=='logbuf' and note.locator('.content mark').inner_text()=='PC' and note.locator('.content code').inner_text()=='snpc'
  note.hover();note.locator('.focus-open').click();wait()
  dlg=q('.focus-window');dlg.locator('.content').click();wait(120)
  assert dlg.locator('.note-input').is_visible() and not dlg.locator('.note-more').is_visible()
  dlg.locator('.note-input').fill('放大编辑后返回');dlg.get_by_text('返回原位').click();wait(420)
  assert note.locator('.content').inner_text()=='放大编辑后返回'
  assert not errors,errors
  print('PASS preview styles, focus view, save and return')
  exit()
 if os.getenv('PAIR51'):
  def settings(**edits):
   tap('更多');tap('显示设置');q('.display-tabs').get_by_text('留白',exact=True).click()
   for name,choice in edits.items():
    sel=setting(name);sel.select_option(choice);wait(120)
    assert sel.input_value()==choice
   tap('关闭');wait()
  tap('留白');a.click(position={'x':26,'y':10});wait(420)
  paper=q('.paper').first
  def add(label,body):
   paper.get_by_text('＋'+label,exact=True).click();wait()
   q('textarea').fill(body);tap('完成');wait()
  def rect(e):
   r=e.bounding_box();z=paper.bounding_box()
   return [round(r['x']-z['x']),round(r['y']-z['y']),round(r['width']),round(r['height'])]
  def center(e):e.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");wait(180)
  def child():return [n for n in db() if n['kind']!='space']
  def choosePair():
   paper.locator('.paper-layout').click();wait(100);q('.pair-start').click();wait()
   q('.pair-option').filter(has_text='exec_once').click()
   q('.pair-option').filter(has_text='查找思路').click()
   q('.panel').get_by_text('等宽并排',exact=True).click();wait(470)
  add('文字','查找思路');add('代码','int exec_once;')
  text=card('text');code=card('code')
  assert rect(code)[0]>rect(text)[0]+rect(text)[2] and rect(code)[1]==rect(text)[1]
  first=child()
  settings(**{'新建 · 自动找空位':'no','展开或调高时':'local'})
  assert first==child()
  add('文字','独立的第三张')
  third=q('.card[data-kind=text]').nth(1)
  assert rect(third)[1]>rect(code)[1]+rect(code)[3]
  snapshot=child()
  original=[rect(e) for e in (text,code,third)]
  print('PASS search on and off at insertion, local expansion does not rewrite stored cards',original)
  choosePair()
  def pair():
   left=rect(code);right=rect(text)
   assert left[0]+left[2]<right[0] and left[1]==right[1] and left[2]==right[2],(left,right)
   assert rect(third)==original[2] and child()==snapshot
  pair()
  tap('↶');wait();assert [rect(e) for e in (text,code,third)]==original
  choosePair();pair()
  t.reload();wait(530);pair()
  t.set_viewport_size({'width':490,'height':860});wait(450)
  assert rect(code)[0]==rect(text)[0] and rect(text)[1]>rect(code)[1]+rect(code)[3]
  assert rect(third)[1]>rect(text)[1]+rect(text)[3]
  t.set_viewport_size({'width':1890,'height':960});wait(450);pair()
  center(code);code.hover();drag(code.locator('.tail-height'),0,195);wait()
  assert rect(third)[1]>rect(code)[1]+rect(code)[3] and rect(text)[1]==rect(code)[1] and rect(third)[1]>original[2][1],(rect(third),rect(code))
  tap('↶');wait();assert [n['layout'] for n in child()]==[n['layout'] for n in snapshot] and rect(third)==original[2];snapshot=child();pair()
  print('PASS local growth, stationary neighbor, undo, third clear on narrow screens')
  print('PASS pick any two, equal widths, untouched third, one undo, reload, narrow fallback')
  old=rect(text);center(code);code.hover();drag(code.locator('.se'),-56,0);wait()
  assert abs(rect(code)[2]-(old[2]-56))<2 and rect(text)==old and rect(third)==original[2],(rect(code),rect(text),old)
  new=rect(code)
  center(text);text.hover();drag(text.locator('.tail-move'),-23,32);wait()
  assert rect(code)==new and abs(rect(text)[1]-old[1]-32)<2 and abs(rect(text)[0]-old[0]+23)<2,(rect(code),new,rect(text),old)
  moved=rect(text)
  t.reload();wait(500)
  assert rect(code)==new and rect(text)==moved
  print('PASS independent corner resizing and manual movement survive refresh')
  settings(**{'新建 · 自动排放':'two','新建 · 自动缩放':'yes','展开或调高时':'flow'})
  add('代码','int normal;\n'*72);add('文字','右侧说明')
  left=q('.card[data-kind=code]').nth(1);right=q('.card[data-kind=text]').nth(2)
  l=rect(left);r=rect(right)
  assert l[2]==r[2] and l[1]==r[1] and l[0]+l[2]<r[0],(l,r)
  assert left.locator('pre').bounding_box()['height']<410 and left.locator('pre').evaluate('e=>e.scrollHeight>e.clientHeight')
  settings(**{'新建 · 自动排放':'column','新建 · 自动缩放':'no'})
  assert rect(left)==l and rect(right)==r
  add('代码','int lower;')
  last=q('.card[data-kind=code]').nth(2)
  assert rect(last)[1]>l[1]+l[3]
  print('PASS automatic free pairs, bounded preview, later settings do not rearrange earlier notes, column append')
  assert not errors,errors
  exit()
 if os.getenv('LAYOUT50'):
  clip=base64.b64encode(a.screenshot()).decode()
  tap('留白');a.click(position={'x':26,'y':10});wait(420)
  paper=q('.paper').first
  def action(label):paper.get_by_text(label,exact=True).click();wait(300)
  def add(label,body):
   action('＋'+label);q('textarea').fill(body);tap('完成');wait()
  add('代码','int render_page_header;\n'*85)
  add('代码','int exec_once;')
  add('文字','查找的思路')
  z=paper.bounding_box()
  paper.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})");wait(150)
  z=paper.bounding_box()
  t.mouse.move(z['x']+z['width']*.85,z['y']+210);paste(clip,True);wait()
  # Reproduce an old layout: all four cards were moved by hand before the long one opened.
  t.evaluate("""()=>{
    const rows=JSON.parse(localStorage.DB)
    const all=Object.entries(rows).filter(([k])=>k.startsWith('margin7:r:')).map(([k,n])=>n)
    const region=all.find(n=>n.kind==='space')
    for(const n of all) {
      if(n===region)continue
      const big=n.payload.text?.startsWith('int trace')
      const [x,y,width]=big?[0,0,880]:n.kind==='text'?[0,120,250]:n.kind==='image'?[.48,220,320]:[.35,240,430]
      n.layout={...n.layout,manual:true,width,layer:{id:region.id,x,y,span:0}}
      if(big)Object.assign(n.layout,{viewportHeight:710,collapsed:true})
    }
    localStorage.DB=JSON.stringify(rows)
  }""")
  t.reload();wait(600)
  long=card('code');short=q('.card[data-kind=code]').nth(1);note=card('text');img=card('image')
  def rect(e):
   r=e.bounding_box();z=paper.bounding_box()
   return [round(r['x']-z['x']),round(r['y']-z['y']),round(r['width']),round(r['height'])]
  def blocks():return [rect(e) for e in (long,note,img,short)]
  def stored():return [n for n in db() if n['kind']!='space']
  def choose(label):
   paper.locator('.paper-layout').click();wait(100)
   q('.paper-modes').get_by_text(label,exact=True).click();wait(320)
  def foldcard():
   long.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
   t.evaluate("window.scrollBy({top:-180,behavior:'instant'})");wait();long.hover(position={'x':114,'y':23})
   card_tools(long).locator('.fold-btn').click();wait(350)
  before=blocks();original=stored()[1:]
  long.locator('.pill').click();wait(450)
  after=blocks()
  def translated(target):
   growth=target[0][3]-before[0][3]
   for old,new in zip(before[1:],target[1:]):
    assert abs(new[1]-old[1]-growth)<2,(before,target)
    assert old[0]==new[0] and old[2:]==new[2:]
   assert max(y+h for x,y,w,h in target)<paper.bounding_box()['height']
  translated(after)
  assert stored()[1:]==original
  print('PASS single translation of all lower items including original pair offsets',before,after)
  snap=stored()
  action('收起');action('展开');assert blocks()==after
  t.reload();wait(600);assert blocks()==after and stored()==snap
  choose('自由摆放');assert blocks()[1:]==before[1:] and stored()==snap
  choose('整体腾位');assert blocks()==after and stored()==snap
  print('PASS parent fold, reload, free and flow switch restore exact geometry without child writes')
  choose('双列整理')
  big,label,pic,small=blocks()
  assert big[0]+big[2]<label[0] and label[1]==big[1]
  assert pic[1]==small[1] and pic[1]>big[1]+big[3] and pic[0]+pic[2]<small[0]
  assert stored()==snap
  t.set_viewport_size({'width':490,'height':820});wait(550)
  def column():
   rows=blocks()
   assert len(set(b[0] for b in rows))==1,rows
   for first,second in zip(rows,rows[1:]):assert first[1]+first[3]<second[1],rows
  column()
  t.set_viewport_size({'width':1890,'height':960});wait(500)
  assert blocks()[0]==big
  choose('单列整理');column()
  choose('恢复原布局');assert blocks()==after and stored()==snap
  print('PASS non-destructive grid, automatic narrow fallback, vertical arrangement and restore')
  pre=long.locator('pre')
  pre.evaluate("e=>e.scrollTop=311");wait()
  def focus(el):
   el.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
   t.evaluate("window.scrollBy({top:-180,behavior:'instant'})");wait()
   el.hover(position={'x':55,'y':20});card_tools(el).locator('.focus-open').click();wait()
  focus(long);dlg=q('dialog.focus-window')
  assert dlg.is_visible() and dlg.locator('pre').evaluate('e=>e.scrollTop')==311
  assert blocks()==after and stored()==snap
  dlg.locator('pre').evaluate("e=>e.scrollTop=178");wait()
  t.keyboard.press('Escape');wait()
  assert not dlg.count() and pre.evaluate('e=>e.scrollTop')==311
  assert stored()==snap and blocks()==after
  focus(long);dlg.get_by_text('编辑',exact=True).click();wait()
  source=dlg.locator('textarea').input_value()+'\n// focused edit'
  dlg.locator('textarea').fill(source);dlg.get_by_text('返回原位').click();wait(460)
  assert not dlg.count() and pre.locator('.src').text_content()==source
  assert blocks()==after and pre.evaluate('e=>e.scrollTop')==311
  print('PASS live code focus, Escape, independent scrolling, save and return')
  foldcard();assert blocks()==before and stored()[1:]==original
  long.locator('.pill').click();wait();assert blocks()==after
  handle=long.locator('.tail-height')
  handle.evaluate("e=>e.scrollIntoView({block:'end',behavior:'instant'})");t.evaluate("window.scrollBy({top:120,behavior:'instant'})");wait()
  drag(handle,0,-470);wait()
  assert 300<rect(long)[3]<420
  translated(blocks())
  assert stored()[1:]==original and not errors
  note.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");wait()
  note.hover();drag(note.locator('.se'),-42,0);wait()
  layout=next(n['layout'] for n in db() if n['kind']=='text')
  assert abs(layout['layer']['y']-120)<1 and abs(layout['width']-208)<2,layout
  foldcard();assert abs(rect(note)[1]-before[1][1])<2
  focus(note);dlg.locator('.content').click();wait()
  dlg.locator('textarea').fill('更新思路');dlg.get_by_text('返回原位').click();wait(460)
  assert note.locator('.content').text_content()=='更新思路'
  assert not errors,errors
  print('PASS resize without threshold jumps, accurate original anchor and text focus')
  exit()
 if os.getenv('FOLD49'):
  nxt=t.locator('p').filter(has_text='关于设备').first
  def gap():return nxt.bounding_box()['y']-a.bounding_box()['y']
  def relative(el):
   r=el.bounding_box();z=paper.bounding_box()
   return [round(r['x']-z['x']),round(r['y']-z['y']),round(r['width']),round(r['height'])]
  def children():return sorted([n for n in db() if n['kind']!='space'],key=lambda n:n['id'])
  def action(label):paper.get_by_text(label,exact=True).click();wait(270)
  def center(el):el.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})");wait(150)
  def expand():action('展开')
  def collapse():action('收起')
  base=gap();clip=base64.b64encode(a.screenshot()).decode()
  tap('留白');a.click(position={'x':26,'y':10});wait(420)
  paper=q('.paper').first
  action('加高')
  action('＋文字');q('textarea').fill('静态函数 trace_and_diff');tap('完成')
  note=card('text')
  note.hover();note.locator('.fold-btn').click();wait()
  assert note.locator('.pill').is_visible()
  action('＋代码')
  q('textarea').fill('\n'.join('int exec_once_'+str(i)+' = '+str(i)+'; // '+'ABCDEFG'*24 for i in range(100)))
  tap('完成');wait()
  code=card('code');pre=code.locator('pre')
  center(code);drag(code.locator('.tail-height'),0,-202)
  center(code);drag(code.locator('.move'),26,20)
  assert next(n for n in children() if n['kind']=='code')['layout']['viewportHeight']>72
  center(paper);z=paper.bounding_box()
  t.mouse.move(z['x']+z['width']*.78,z['y']+184);paste(clip,True)
  img=card('image')
  assert 'in-region' in img.get_attribute('class')
  pre.evaluate('e=>e.scrollTo(94,334)');wait()
  def offsets():return pre.evaluate('e=>[e.scrollLeft,e.scrollTop]')
  def geometry():return [relative(e) for e in (paper,note,code,img)]
  scroll=offsets();assert scroll==[94,334],scroll
  snapshot=children();coords=geometry();space=gap()
  def folded():
   assert paper.locator('.paper-toggle').get_attribute('aria-expanded')=='false'
   assert paper.locator('.paper-count').inner_text()=='3 项'
   assert not q('.card:visible').count() and not paper.get_by_text('移除留白').is_visible()
   assert 20<gap()-base<65,(base,gap())
   assert children()==snapshot
  def opened():
   assert geometry()==coords,(geometry(),coords)
   assert children()==snapshot and abs(gap()-space)<2
   assert note.locator('.pill').is_visible() and img.is_visible()
   assert offsets()==scroll,(offsets(),scroll)
  collapse();folded();expand();opened()
  print('PASS mixed child states, actual paragraph spacing, manual dimensions, scroll and unchanged child revisions',coords,scroll)
  collapse();folded();tap('↶');wait();opened()
  collapse();t.reload();wait(550);folded();expand();opened()
  print('PASS one-step undo, folded refresh, restored geometry and scroll on both axes')
  collapse();tap('索引');q('.panel .name').filter(has_text='exec_once_0').first.click();wait(470);opened()
  assert code.evaluate('e=>e.getBoundingClientRect().top<innerHeight && e.getBoundingClientRect().bottom>0')
  print('PASS jump into folded paper without unfolding siblings')
  # Change the mix of open and closed cards and verify it is the latest state that survives.
  note.locator('.pill').click();wait();center(code);code.hover();card_tools(code).locator('.fold-btn').click();wait()
  collapse();expand()
  assert note.locator('.content').is_visible() and code.locator('.pill').is_visible()
  code.locator('.pill').click();wait();assert offsets()==scroll
  note.hover();note.locator('.fold-btn').click();wait()
  print('PASS latest child choices replace the earlier mix, individual code fold restores offsets')
  action('＋文字');q('textarea').fill('收起前我正在编辑');collapse()
  assert not q('textarea:visible').count()
  expand();assert q('.content').filter(has_text='收起前我正在编辑').is_visible()
  tap('留白');nxt.click(position={'x':20,'y':10});wait(440)
  other=q('.paper').nth(1)
  assert other.is_visible()
  collapse();assert other.get_by_text('加高').is_visible()
  t.set_viewport_size({'width':580,'height':800});wait()
  assert paper.bounding_box()['height']<58 and not q('.card:visible').count()
  expand();assert code.is_visible() and note.locator('.pill').is_visible()
  print('PASS save pending edits, independent regions, narrow reflow')
  assert not errors
  c.close();raise SystemExit
 if os.getenv('TEXT481'):
  def read():
   return next(n for n in db() if n['kind']=='text')
  def bb(el):return el.bounding_box()
  def center(el):el.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})");wait(150)
  def resize(handle,dx,dy):
   center(note);note.hover()
   old=bb(note);drag(note.locator(handle),dx,dy)
   now=bb(note)
   print(handle,dx,dy,old['width'],old['height'],'->',now['width'],now['height'])
   assert abs(now['height']-old['height']-dy)<2 and abs(now['width']-old['width']-dx)<2,(old,now)
  tap('＋ 添加');q('.add-grid').get_by_text('文字',exact=True).click();wait()
  note=card('text');inp=note.locator('textarea')
  inp.fill('我当时的理解');wait(500)
  resize('.se',-30,92)
  assert inp.is_visible() and inp.input_value()=='我当时的理解'
  resize('.tail-height',0,-38)
  h=bb(inp)['height']
  words='理解 MMIO 的过程\n'*22
  inp.fill(words);wait(630)
  assert abs(bb(inp)['height']-h)<1
  tap('完成');wait()
  body=note.locator('.content')
  assert abs(bb(body)['height']-h)<1 and body.evaluate('n=>n.scrollHeight>n.clientHeight')
  resize('.tail-height',0,42)
  final=bb(body)['height']
  assert read()['layout']['viewportHeight']==final
  t.reload();wait(550)
  assert bb(body)['height']==final
  center(note);body.click();wait()
  assert inp.input_value()==words and bb(inp)['height']==final
  resize('.sw',0,-24)
  tap('完成');wait()
  center(note);note.locator('.tail-height').dblclick();wait()
  assert read()['layout'].get('viewportHeight') is None and bb(body)['height']>final
  print('PASS ordinary text edit, preview, scroll, both axes, reload, auto reset')
  t.evaluate("localStorage.clear()");t.reload();wait(500)
  tap('留白');a.click(position={'x':26,'y':10});wait(450)
  paper=q('.paper')
  paper.get_by_text('＋文字',exact=True).click();wait()
  inp.fill('反复想一想');tap('完成');wait()
  original=read()['layout']
  old=bb(paper)['height']
  resize('.tail-height',0,292)
  assert bb(paper)['height']>old+40
  resized=dict(read()['layout']['layer']);assert resized.pop('rest')>0 and resized==original['layer']
  assert not read()['layout']['manual']
  t.set_viewport_size({'width':740,'height':790});wait(460)
  resize('.tail-height',0,-106);resize('.se',0,50)
  center(note);note.hover();note.get_by_text('设置',exact=True).click();wait()
  tap('自动高度');wait()
  assert read()['layout'].get('viewportHeight') is None and bb(body)['height']<80
  assert not errors,errors
  print('PASS text in paper, parent growth, retained automatic layout, narrow screen and settings reset')
  exit()
 if os.getenv('INLINE48'):
  def box(el):return el.bounding_box()
  nxt=t.locator('p').filter(has_text='关于设备').first
  def distance():return box(nxt)['y']-box(a)['y']
  before=distance()
  def quick():
   q('.dock').get_by_text('留白',exact=True).click();wait(140)
  quick();a.click(position={'x':16,'y':10});wait(480)
  paper=q('.paper').first
  def inline():
   assert q('.paper').count()==1 and paper.locator('select').count()==0
   r=box(paper);b=box(a)
   assert abs(r['x']-b['x'])<3 and abs(b['width']-r['width'])<3 and r['y']>=b['y']+b['height']-1,(r,b)
  inline();assert distance()>before+300
  quick();t.mouse.click(box(a)['x']-40,box(a)['y']+12);wait(440);inline()
  assert len([n for n in db() if n['kind']=='space'])==1
  paper.get_by_text('＋代码',exact=True).click();wait()
  q('textarea').fill('int a = 1;');tap('完成');wait()
  rec=next(n for n in db() if n['kind']=='space')
  assert rec['payload']=={'height':340}
  # Previous versions may have stored a preferred margin. Keep the same record and its children.
  t.evaluate('''()=>{let rows=JSON.parse(localStorage.DB);for(let n of Object.values(rows))if(n?.kind==='space')n.payload.position='right';localStorage.DB=JSON.stringify(rows)}''')
  t.reload();wait(600);inline()
  for w in [740,2240]:
   t.set_viewport_size({'width':w,'height':920});wait(380);inline()
   child=box(card('code'));r=box(paper)
   assert child['y']>=r['y'] and child['x']>=r['x']-1 and child['x']+child['width']<=r['x']+r['width']+1
  assert next(n for n in db() if n['kind']=='code')['layout']['layer']['id']==rec['id']
  paper.get_by_text('加高',exact=True).click();wait()
  assert next(n for n in db() if n['kind']=='space')['payload']=={'height':500}
  print('PASS inline only, repeat insertion, old side record and children retained, resize')
  tap('更多');tap('显示设置');q('.display-tabs').get_by_text('留白',exact=True).click()
  assert set(q('.display-ui select').evaluate_all("els=>els.map(e=>e.getAttribute('aria-label'))"))=={'新留白','展开留白时','收起留白时','点回讲义时','新卡默认宽度','文字卡宽度','代码卡宽度','图片卡宽度','单词卡宽度','长留白快捷栏','新建 · 自动找空位','新建 · 自动缩放','新建 · 自动排放','展开或调高时','底栏留白按钮'}
  assert q('.display-ui select[aria-label="长留白快捷栏"]').input_value()=='show' 
  assert q('.display-ui select[aria-label="展开或调高时"]').input_value()=='flow'
  setting('底栏留白按钮').select_option('hide');wait()
  assert q('.dock button').count()==5
  setting('底栏留白按钮').select_option('show');wait()
  assert q('.dock button').count()==6 and not errors,errors
  print('PASS inline settings, optional dock shortcut and default flow mode')
  exit()
 if os.getenv('ERASE47'):
  pop=q('.recall-pop')
  def openword():
   xy=t.evaluate("""()=>{const r=Array.from(CSS.highlights.get('margin-recall-term'))[0].getClientRects()[0];return [r.left+7,r.top+6]}""")
   t.mouse.click(*xy);wait()
  mark(False);tap('记释义');q('.recall-input .write-body').fill('同样的一句话');tap('保存释义')
  first=db()[0]['id']
  t.goto('https://ysyx.oscc.cc/docs/2407/d/other.html');wait(450)
  openword();tap('＋ 新增理解');q('.recall-input .write-body').fill('同样的一句话')
  assert q('.recall-duplicate').is_visible()
  tap('保存新理解');wait()
  second=next(n['id'] for n in db() if n['id']!=first)
  openword();assert pop.locator('.recall-trash').count()==2
  pop.locator('.recall-trash[data-record="'+first+'"]').click();wait()
  assert [n['id'] for n in db()]==[second] and pop.locator('section').count()==1,(db(),pop.inner_text() if pop.is_visible() else 'hidden')
  q('.notice-action').click();wait()
  assert len(db())==2
  print('PASS duplicate warning, delete exactly one across chapters, immediate undo')
  tap('更多');tap('跨页回看')
  q('.recall-item .recall-trash[data-record="'+second+'"]').click();wait()
  assert q('.recall-item').count()==1 and db()[0]['id']==first
  q('.recall-item .recall-edit').click();wait()
  tap('删除这条');wait()
  assert not db() and not t.evaluate("CSS.highlights.get('margin-recall-term')?.size")
  t.reload();wait(500);tap('模块');tap('回收站');tap('恢复');wait()
  assert len(db())==1 and not errors,errors
  print('PASS management and editor delete, last mark cleared, recycle after reload')
  exit()
 if os.getenv('STYLES46'):
  def cfg(group):
   tap('更多');tap('显示设置')
   q('.display-tabs').get_by_text(group,exact=True).click()
  def choice(label,value):
   setting(label).select_option(value);wait(100)
  def color(label,value):
   q('input[aria-label="'+label+'"]').evaluate("""(n,v)=>{n.value=v;n.dispatchEvent(new Event('input'));n.dispatchEvent(new Event('change'))}""",value);wait(150)
  def sheets():return t.evaluate("""()=>[...document.head.querySelectorAll('style')].filter(s=>s.textContent.includes('::highlight')).map(s=>s.textContent).join(' ')""")
  cfg('原文标注');color('标注颜色','#ed4a67');choice('标注样式','double');choice('标注线宽','2');tap('关闭')
  t.mouse.move(50,50);wait()
  before=a.screenshot()
  mark(False);q('.markMenu .sw').first.click();wait()
  assert 'double #ed4a67' in sheets()
  t.mouse.move(50,50);wait();assert a.screenshot()!=before
  mark(False);tap('样式');color('本处颜色','#7541ff')
  q('select[aria-label=本处样式]').select_option('wavy');tap('应用到此处')
  assert 'wavy #7541ff' in sheets() and db()[0]['payload']['custom']['pattern']=='wavy'
  cfg('原文标注');choice('标注样式','solid');tap('关闭')
  assert 'wavy #7541ff' in sheets()
  print('PASS rendered custom color, double underline, independent per-mark overrides')
  cfg('跨页回看');choice('释义样式','dashed');color('释义颜色','#3070bc');tap('关闭')
  mark(False);tap('记释义');q('.recall-input .write-body').fill('地址映射');tap('保存释义')
  assert 'dashed #3070bc' in sheets()
  cfg('手绘');color('画笔颜色','#ab1290');color('附图标记颜色','#d36714');choice('画笔粗细','5');choice('笔迹线型','dotted');choice('附图标记样式','both');tap('关闭')
  mark(False);tap('手绘')
  assert q('.palette input[type=color]').input_value()=='#ab1290'
  x=a.bounding_box()['x']+32;y=a.bounding_box()['y']+26
  t.mouse.move(x,y);t.mouse.down();t.mouse.move(x+140,y+50,steps=13);t.mouse.up();tap('完成手绘');wait()
  assert '#d3671433' in sheets()
  t.reload();wait(500)
  css=sheets()
  assert all(s in css for s in ['dashed #3070bc','#d3671433','wavy #7541ff'])
  def overlap():
   x,y=t.evaluate("""()=>{const b=[...CSS.highlights.get('margin-sketch-quote')][0].getBoundingClientRect();return [b.x+8,b.y+7]}""")
   t.mouse.click(x,y);wait()
   assert q('.markMenu').get_by_text('原文标注').is_visible()
  overlap();tap('回看释义');assert '地址映射' in q('.recall-pop').inner_text()
  t.keyboard.press('Escape');overlap();tap('展开 / 收起手绘');wait()
  path=q('.ink-art polyline')
  assert path.get_attribute('stroke')=='#ab1290' and path.get_attribute('stroke-dasharray') and path.get_attribute('stroke-width')=='5'
  print('PASS drawing style, unique attachment and definition lines, overlap chooser, persistence')
  import zipfile
  tap('更多')
  with t.expect_download() as file:tap('导出今天')
  with zipfile.ZipFile(file.value.path()) as z:
   assert 'wavy #7541ff' in z.read('index.html').decode()
   assert b'stroke-dasharray' in z.read(next(n for n in z.namelist() if n.endswith('.svg')))
  assert not errors,errors
  print('PASS HTML and SVG preserve per-highlight appearance and dotted ink')
  c.close();raise SystemExit(0)
 if os.getenv('CAM46'):
  tap('更多');tap('显示设置')
  q('.display-tabs').get_by_text('英语词卡',exact=True).click()
  setting('词卡标记样式').select_option('wavy')
  tap('关闭');mark(False);tap('＋单词')
  word=card('vocabulary')
  assert not word.locator('.lex-context').count()
  assert t.evaluate("""()=>[...document.head.querySelectorAll('style')].some(s=>s.textContent.includes('wavy #4774bf'))""")
  assert t.evaluate("CSS.highlights.get('margin-recall-word').size")>=1
  before=db()[-1]
  word.locator('.dictionary-link').click();wait()
  assert q('.dictionary-draft .write-line-body').text_content()=='' and t.evaluate('window.lookupURL').endswith('q=MMIO')
  t.evaluate("window.returnSelection('简短释义')");wait()
  assert q('.dictionary-draft .write-line-body').text_content()=='简短释义' and db()[-1]==before
  tap('追加释义');wait()
  assert word.locator('.lex-meaning').inner_text().split()==(before['payload']['text']+'\n简短释义').split()
  t.evaluate("window.returnSelection('修改前的摘录')");wait()
  q('.dictionary-draft .write-line-body').fill('自己整理的释义');tap('替换释义')
  t.reload();wait(550);assert word.locator('.lex-meaning').inner_text()=='自己整理的释义'
  toggle('剑桥选义');tap('关闭')
  assert not word.locator('.dictionary-link').count() and word.locator('.lex-meaning').is_visible()
  assert not errors,errors
  print('PASS default compact card, word underline, paired lookup preview, append and replace, independent toggle')
  c.close();raise SystemExit(0)
 if os.getenv('DAILY'):
  import zipfile
  from datetime import datetime
  assert q('.dock button').count()==6
  tap('更多');tap('导出今天')
  assert '今天还没有' in q('.toast').inner_text()
  mark(False);tap('记释义');q('.recall-input .write-body').fill('外设与访存');tap('保存释义')
  mark(False);tap('＋单词')
  mark(False);tap('＋文字')
  q('textarea').fill('第一次观察 <img src=x onerror=alert(1)>');tap('完成')
  note=card('text')
  t.mouse.move(32,140);t.keyboard.press('Escape');wait()
  assert q('.references').count()==0 and not note.locator('.rel-trigger').is_visible()
  assert note.locator('.rel-mini').is_visible()
  assert note.locator('.rel-mini').inner_text()=='MMIO · 1'
  assert note.locator('.rel-trigger').inner_text()=='1'
  assert 'MMIO' in note.locator('.rel-trigger').get_attribute('title')
  note.locator('.rel-mini').click();wait();assert 'MMIO' in q('.panel .rel-jump').first.inner_text()
  tap('关闭')
  clip=a.screenshot()
  mark(False);paste(base64.b64encode(clip).decode(),True)
  assert card('image').is_visible()
  mark(False);tap('手绘')
  x=a.bounding_box()['x']+45;y=a.bounding_box()['y']+22
  t.mouse.move(x,y);t.mouse.down();t.mouse.move(x+82,y+38,steps=10);t.mouse.up();tap('完成手绘')
  assert not q('.ink-art').count()
  toggle('图片');tap('关闭')
  assert not card('image').count()
  print('PASS compact links, empty day, selected text, hidden image and folded drawing')
  t.goto('https://ysyx.oscc.cc/docs/2407/d/other.html');wait(560)
  mark(False);tap('＋代码')
  code='uint32_t addr = 0xa0000048;\n\t// 中文 </code> <script>alert(3)</script>\n\treturn addr;'
  q('textarea').fill(code)
  with t.expect_download(timeout=6000) as package:t.keyboard.press('Alt+Shift+e')
  wait()
  day=t.evaluate("new Date().toLocaleDateString('sv-SE')")
  assert package.value.suggested_filename=='YSYX-'+day+'.zip'
  with zipfile.ZipFile(package.value.path()) as z:
   assert z.testzip()==None
   files={k:z.read(k) for k in z.namelist()}
  assert len(files)==5,files.keys()
  assert '外设与访存' in files['notes.md'].decode()
  assert code in files['notes.md'].decode()
  assert next(v for k,v in files.items() if k.endswith('.c'))==code.encode()
  assert next(v for k,v in files.items() if k.endswith('.png'))==clip
  assert b'<polyline' in next(v for k,v in files.items() if k.endswith('.svg'))
  assert b'<script>' not in files['index.html']
  print('PASS downloaded ZIP CRC, markdown, byte-exact code and original screenshot')
  other=c.new_page()
  def offline(r):
   key=r.request.url.split('/export/')[1]
   r.fulfill(body=files[key],content_type={'svg':'image/svg+xml','png':'image/png','html':'text/html;charset=utf-8'}[key.split('.')[-1]]) if key in files else r.abort()
  other.route('https://example.org/export/**',offline)
  other.goto('https://example.org/export/index.html')
  assert other.locator('section').count()==2
  assert other.locator('article').count()==8,other.locator('main').inner_text()
  assert other.locator('img').count()==2
  assert other.locator('img').evaluate_all("els=>els.every(e=>e.complete&&e.naturalWidth>0)")
  assert other.locator('pre code').text_content()==code
  assert other.locator('script').count()==0
  assert other.locator('a[href^="#n"]').count()>=4
  assert '内存映射' in other.locator('main').inner_text()
  print('PASS HTML offline load, 2 pages, 8 records, exact text, links, no active user markup')
  other.close()
  tap('更多')
  with t.expect_download(timeout=5500) as out:tap('导出今天')
  with zipfile.ZipFile(out.value.path()) as z:assert z.read('index.html')==files['index.html']
  assert not errors,errors
  assert q('.dock button').count()==6
  toggle('每日导出');tap('关闭');tap('更多')
  assert not q('.panel').get_by_text('导出今天',exact=True).count()
  tap('关闭')
  print('PASS command and shortcut produce the same report, module toggle')
  c.close();raise SystemExit(0)
 if os.getenv('OCCURRENCE'):
  mark(False);tap('记释义');q('.recall-input .write-body').fill('第一处理解');tap('保存释义')
  old=db()[0]
  tap('更多');tap('显示设置');q('.display-tabs').get_by_text('跨页回看').click()
  for label,value in [('新增理解时','copy'),('浮窗修改入口','no'),('打开方式','click')]:
   setting(label).select_option(value);wait(100)
  tap('关闭')
  coords=t.evaluate("""()=>{let ranges=Array.from(CSS.highlights.get('margin-recall-term'));if(ranges.length<2)throw Error('fixture needs 2 occurrences');const r=ranges[1];let rect=r.getBoundingClientRect();scrollBy(0,rect.top-innerHeight/2);return ranges.length}""")
  wait(640)
  x,y=t.evaluate("""()=>{const rect=Array.from(CSS.highlights.get('margin-recall-term'))[1].getBoundingClientRect();return [rect.x+5,rect.y+6]}""")
  t.mouse.click(x,y);wait()
  assert not q('.recall-pop').get_by_text('修改这条').count()
  tap('＋ 新增理解')
  assert q('.recall-input .write-body').text_content()=='第一处理解'
  q('.recall-input .write-body').fill('第二处理解');tap('保存新理解')
  assert db()[0]==old and db()[1]['anchor']!=old['anchor']
  assert db()[1]['anchor']['exact']=='MMIO'
  mark(False);q('.sw').first.click();wait()
  mark(False);q('.markMenu').get_by_text('回看',exact=True).click();wait()
  assert q('.recall-pop').is_visible() and q('.recall-pop section').count()==2
  assert not errors,errors
  print('PASS two MMIO occurrences on one page, independent anchors, optional auto-copy, hide edits, highlighted term access')
  c.close();raise SystemExit(0)
 if os.getenv('TIMELINE'):
  original=t.url
  def where(idx=0):
   return t.evaluate("""i=>{let r=Array.from(CSS.highlights.get('margin-recall-term'))[i].getClientRects()[0];return [r.left+7,r.top+7]}""",idx)
  def open_word(idx=0):
   t.mouse.click(*where(idx));wait(120);assert pop.is_visible()
  def select(label,value):
   setting(label).select_option(value);wait(140)
  def settings():
   tap('更多');tap('显示设置');q('.display-tabs').get_by_text('跨页回看',exact=True).click()
  pop=q('.recall-pop')
  mark(False);tap('记释义')
  q('.recall-input .write-body').fill('第一次 · 我以为是内存');tap('保存释义')
  first=db()[0]
  second='https://ysyx.oscc.cc/docs/2407/d/second.html'
  t.goto(second);wait(400)
  open_word();tap('＋ 新增理解')
  assert q('.recall-input .write-body').text_content()==''
  tap('带入上次内容');assert q('.recall-input .write-body').text_content()==first['payload']['text']
  q('.recall-input .write-body').fill('第二次 · 访问外设寄存器');tap('保存新理解')
  assert len(db())==2 and db()[0]==first and db()[1]['page'].endswith('second.html')
  assert db()[1]['anchor']['exact']=='MMIO'
  open_word();assert '第 2 次' in pop.locator('section').first.inner_text()
  pop.locator('section').last.get_by_text('修改这条').click();wait()
  q('.recall-input .write-body').fill('第一回 · 改错字');tap('保存修改')
  assert len(db())==2 and db()[0]['createdAt']==first['createdAt']
  open_word();assert '第一回' in pop.locator('section').last.inner_text()
  pop.locator('section').last.get_by_text('修改这条').click();wait()
  q('.recall-input .write-body').fill('第三次 · 映射到地址空间');tap('另存为新理解');wait()
  assert len(db())==3 and db()[2]['page'].endswith('second.html') and db()[0]['payload']['text']=='第一回 · 改错字'
  print('PASS new definition binds current occurrence, copying, correction keeps creation order, save-as keeps history')
  settings();select('打开方式','click');select('释义深浅','strong');select('时间顺序','old');select('默认展开','one');select('原文摘录','off');tap('关闭')
  t.reload();wait(520)
  t.mouse.move(*where());wait(550);assert not pop.is_visible()
  open_word();assert pop.locator('section').count()==1 and '第三次' in pop.inner_text()
  tap('查看全部 3 条')
  assert pop.locator('section').count()==3 and '第一回' in pop.locator('section').first.inner_text()
  assert not pop.locator('.recall-quote').count()
  pop.locator('section').last.get_by_text('关联',exact=True).click();wait()
  q('.panel .rel-create').filter(has_text='代码').click();wait()
  t.keyboard.insert_text('int rtc = 42;');wait(600)
  assert db()[-1]['extensions']['relatedIds']==[db()[2]['id']]
  t.goto('https://ysyx.oscc.cc/docs/2407/d/third.html');wait(440)
  open_word();tap('查看全部 3 条')
  assert pop.locator('.recall-code').count()==1 and 'rtc' in pop.locator('section').last.inner_text()
  settings();select('显示关联代码','no');tap('关闭');open_word();tap('查看全部 3 条')
  assert not pop.locator('.recall-code').count()
  pop.locator('section').first.get_by_text('回原文').click();wait(720)
  assert t.url.startswith(original+'#ysyx-note-')
  assert not errors,errors
  print('PASS click only, recent and full history, oldest first, exact definition links, opt-out, jump to original')
  c.close();raise SystemExit(0)
 if os.getenv('CODELINK'):
  def pick():
   mark(False);tap('＋ 添加')
  pick()
  assert '关联选区' in q('.add-target').inner_text() and 'MMIO' in q('.add-target').inner_text(),q('.add-target').inner_text()
  q('.add-grid').get_by_text('代码',exact=True).click();wait()
  q('textarea').fill('int isa_exec_once(void) { return 1; }');tap('完成')
  code=card('code')
  assert len(db())==2 and db()[1]['extensions']['relatedIds']==[db()[0]['id']],db()
  assert code.locator('.head .rel-mini').inner_text()=='MMIO · 1'
  code.hover();wait()
  assert t.evaluate("CSS.highlights.get('margin-related-source')?.size")==1
  pos=t.evaluate("""()=>{let r=Array.from(CSS.highlights.get('ysyx-v3-marker-0'))[0].getClientRects()[0];return [r.x+6,r.y+5]}""")
  t.mouse.move(*pos);wait(130);assert q('.card.rel-matched').count()==1
  t.mouse.click(*pos);wait(140)
  q('.rel-view-code').click();wait()
  assert q('.card.focus').count()==1
  print('PASS dock selection capture, linked code header, both hover directions and direct code jump')
  code.locator('.rel-mini').click();wait()
  q('.panel').get_by_text('解除',exact=True).click();wait();tap('关闭')
  assert code.locator('.rel-unlinked').count()==1
  code.locator('.rel-unlinked').click();wait()
  assert 'MMIO' in q('.panel .rel-item').inner_text()
  tap('关闭')
  mark(False);tap('连已有代码')
  assert q('.panel .rel-add').count()==1
  q('.panel .rel-add').click();wait();t.reload();wait(550)
  assert code.locator('.head .rel-mini').inner_text()=='MMIO · 1'
  assert len(db())==2
  tap('更多');tap('显示设置');tap('关联提示')
  for label,value in [('底栏添加时','block'),('悬停时双向提示','no'),('代码栏关联入口','no'),('选区代码按钮','no')]:
   setting(label).select_option(value);wait(70)
  tap('关闭');code.hover();wait()
  assert not code.locator('.rel-mini').count() and not t.evaluate("CSS.highlights.has('margin-related-source')")
  mark(False);assert not q('.rel-view-code').count()
  tap('＋ 添加');assert '关联选区' not in q('.add-target').inner_text()
  t.goto('https://ysyx.oscc.cc/docs/2407/d/other.html');wait(510)
  xy=t.evaluate("""()=>{let r=Array.from(CSS.highlights.get('margin-recall-term'))[0].getClientRects()[0];return [r.left+7,r.top+7]}""")
  t.mouse.click(*xy);wait()
  assert 'isa_exec_once' in q('.recall-code summary').inner_text()
  q('.recall-code summary').click();wait();tap('打开代码卡');wait(660)
  assert t.url.endswith('#ysyx-note-'+db()[1]['id'])
  assert not errors,errors
  print('PASS unlink, existing code, no duplicate, persistence, preferences, cross-page source lookup')
  c.close();raise SystemExit(0)
 if os.getenv('RECALL'):
  origin=t.url
  def lines():
   return t.evaluate("Array.from(CSS.highlights.get('margin-recall-term')||[],r=>r.toString())")
  def where():
   return t.evaluate("""()=>{let r=Array.from(CSS.highlights.get('margin-recall-term'))[0].getClientRects()[0];return [r.left+7,r.top+7]}""")
  mark(False);tap('记释义')
  q('.recall-input .write-body').fill('第一回，地址对应设备寄存器');tap('保存释义');wait()
  assert lines().count('MMIO')>=1,lines()
  assert not marks() and len(db())==1
  t.mouse.move(*where());wait(480)
  pop=q('.recall-pop')
  assert pop.is_visible() and '第一回' in pop.inner_text()
  t.mouse.click(*where());wait()
  assert pop.is_visible()
  t.keyboard.press('Escape');assert not pop.is_visible()
  t.goto('https://ysyx.oscc.cc/docs/2407/d/other.html');wait(650)
  assert len(lines())>0 and not q('.card').count()
  t.mouse.click(*where());wait();assert '第一回' in pop.inner_text()
  tap('修改这条');q('.recall-input .write-body').fill('补充，读写外设');tap('保存修改')
  mark(False);tap('记释义');q('.recall-input .write-body').fill('第二回，普通访存指令');tap('保存新理解')
  t.mouse.click(*where());wait()
  assert pop.locator('section').count()==2 and '第二回' in pop.locator('section').first.inner_text()
  pop.locator('section').last.get_by_text('回原文').click();wait(780)
  assert t.url.startswith(origin+'#ysyx-note-')
  print('PASS inline lookup, pin, escape, multi-page source, chronological explanations, edit, jump')
  tap('更多');tap('跨页回看')
  q('.recall-toggle input').uncheck();wait();assert not lines()
  t.reload();wait(500);assert not lines()
  tap('更多');tap('跨页回看');q('.recall-toggle input').check();wait()
  assert lines();tap('关闭')
  mark(False);tap('＋单词')
  t.goto('https://ysyx.oscc.cc/docs/2407/d/third.html');wait(520)
  t.mouse.click(*where());wait()
  assert '内存映射' in pop.inner_text()
  mark(False);tap('＋文字');t.keyboard.insert_text('只在讲义出现');wait(590)
  t.goto('https://ysyx.oscc.cc/docs/2407/d/fourth.html');wait(520)
  t.mouse.click(*where());wait()
  assert '只在讲义出现' in pop.inner_text()
  tap('隐藏');assert not lines() and not pop.is_visible()
  tap('显示');assert lines()
  toggle('跨页回看');tap('关闭');assert not lines()
  toggle('跨页回看');tap('关闭');assert lines()
  print('PASS preferences, auto vocabulary, linked explanation, hide, disable, reactivate')
  state=t.evaluate("JSON.parse(localStorage.DB)")
  outside=c.new_page()
  outside.route('https://example.org/**',lambda r:r.fulfill(body='<html><body><article><p>Test <b>MM</b>IO test xMMIO mmio_1</p><textarea>MMIO</textarea><pre>MMIO</pre></article></body></html>',content_type='text/html; charset=utf-8'))
  outside.goto('https://example.org/test')
  outside.evaluate("""data=>{window.chrome??={};window.chrome.storage={local:{get:async()=>data},onChanged:{addListener(){},removeListener(){}}}}""",state)
  reader=(D/'recall.reader.js').read_text().replace('mode: "closed"','mode: "open"')
  def clip():
   return outside.locator('p').first.screenshot()
  without=clip()
  outside.evaluate(reader);wait()
  assert outside.evaluate("CSS.highlights.get('margin-recall-term')?.size")==1
  assert without!=clip(), 'underline not painted'
  outside.locator('b').click();wait()
  preview=outside.locator('margin-review .recall-pop')
  assert preview.is_visible() and '第二回' in preview.inner_text() and '只在讲义出现' not in preview.inner_text()
  assert preview.locator('a').first.get_attribute('href').startswith('https://ysyx.oscc.cc/docs/')
  outside.evaluate(reader);wait()
  assert clip()==without
  assert not outside.locator('margin-review').count() and not outside.evaluate("CSS.highlights.has('margin-recall-term')")
  print('PASS separate reader, inline HTML, skip code and inputs, no private text notes, teardown')
  assert not errors,errors
  c.close();raise SystemExit(0)
 if os.getenv('QUOTES'):
  mark(False);tap('手绘');tap('收起工具')
  assert b('橡皮').is_hidden() and b('完成手绘').is_visible()
  tap('展开工具');tap('取消');assert len(db())==0
  mark(False);tap('手绘');assert q('.ink-after input').is_checked()
  x=a.bounding_box()['x']+60;y=a.bounding_box()['y']+16
  t.mouse.move(x,y);t.mouse.down();t.mouse.move(x+80,y+42,steps=8);t.mouse.up()
  tap('完成手绘');wait()
  assert len(db())==1 and db()[0]['layout']['collapsed']
  assert not card('ink').count()
  def clickQuote():
   xy=t.evaluate("""()=>{const r=Array.from(CSS.highlights.get('margin-sketch-quote'))[0].getClientRects()[0];return [r.left+5,r.top+6]}""")
   t.mouse.click(*xy);wait(340)
  clickQuote()
  assert q('.ink-art polyline').count()==1
  assert abs(q('.ink-art').bounding_box()['x']-x+9)<3
  clickQuote();assert not card('ink').count()
  t.reload();wait(550);clickQuote();assert q('.ink-art polyline').count()==1
  x0,y0=q('.ink-art polyline').first.evaluate("el=>{let p=el.points.getItem(0).matrixTransform(el.getScreenCTM());return [p.x,p.y]}")
  t.mouse.click(x0+2,y0+1);wait()
  card('ink').locator('.fold-btn').click();wait();assert not card('ink').count()
  print('PASS cancel, auto fold, quote expand/collapse, reload and toolbar')
  mark(False);tap('手绘');q('.ink-after input').uncheck()
  t.mouse.move(430,y);t.mouse.down();t.mouse.move(524,y+32,steps=6);t.mouse.up()
  tap('完成手绘');assert card('ink').is_visible()
  assert not db()[-1]['layout']['collapsed']
  clickQuote();assert q('.ink-art').count()==2
  clickQuote();assert q('.ink-art').count()==0
  toggle('原文高亮');tap('关闭')
  assert q('.card.folded').count()==2
  q('.card.folded .pill').first.click();wait();assert q('.ink-art').count()==1
  assert not errors,errors
  t.keyboard.press('Alt+Shift+h');wait();assert b('显示').is_visible()
  t.keyboard.press('Alt+Shift+h');wait();assert card('ink').is_visible()
  print('PASS keep open, multiple drawings, palette, hide and fallback when highlighting disabled')
  c.close();raise SystemExit(0)
 if os.getenv('PREFS44'):
  mark(False);tap('＋单词')
  word=card('vocabulary')
  def size(selector,root=word):return root.locator(selector).evaluate('e=>getComputedStyle(e).fontSize')
  def change(label,value):
   setting(label).select_option(value)
   wait(110)
  def settings():
   tap('更多');tap('显示设置')
  t.mouse.move(50,50);t.keyboard.press('Escape');wait()
  if os.getenv('CHECK_UI'):word.screenshot(path='/tmp/word44.png',animations='disabled')
  assert size('.lex strong')=='20px' and size('.lex-meaning')=='14px'
  assert size('.rel-mini')=='10px' and word.locator('.lex-context').is_hidden()
  assert word.locator('.lex-actions').is_hidden()
  word.locator('.rel-mini').click();wait();assert 'MMIO' in q('.panel .rel-jump').first.inner_text();tap('关闭')
  mark(False);tap('＋文字')
  q('textarea').fill('每条指令都会写入日志吗？');tap('完成')
  note=card('text')
  saved=db()
  assert note.locator('.rel-mini').inner_text()=='MMIO · 1'
  other=tab()
  settings()
  if os.getenv('CHECK_UI'):q('.panel').screenshot(path='/tmp/prefs44.png',animations='disabled')
  change('单词字号','24');change('释义字号','16');change('原文字号','12');change('原文例句','line')
  assert size('.lex strong')=='24px' and size('.lex-meaning')=='16px'
  assert size('.lex-context')=='12px' and word.locator('.one-line').is_visible()
  assert size('.lex strong',q('.card[data-kind=vocabulary]',other))=='24px'
  change('原文例句','full')
  assert word.locator('.lex-context').is_visible() and not word.locator('.one-line').count()
  change('原文例句','off');change('编辑与复习','always')
  assert word.locator('.lex-actions').is_visible() and not word.locator('.lex-context').count()
  assert not word.locator('.lex-more').count()
  print('PASS compact word card, pronunciation controls, inline count, four contexts, live update across tabs')
  tap('关联提示');change('提示字号','12');change('摘要长度','4');change('显示方式','count')
  assert size('.rel-mini',note)=='12px' and note.locator('.rel-mini').inner_text()=='1'
  change('显示方式','tools');tap('关闭')
  assert not word.locator('.rel-mini').count()
  note.hover();wait();assert note.locator('.rel-trigger').is_visible()
  settings();tap('关联提示');change('显示方式','off');tap('关闭')
  note.hover();wait();assert note.locator('.rel-trigger').is_hidden()
  note.locator('.tools').get_by_text('设置',exact=True).click();wait();tap('管理关联')
  assert q('.panel .rel-label').first.inner_text()=='已关联 · 1'
  assert 'MMIO' in q('.panel .rel-jump').first.inner_text()
  t.reload();wait(480)
  assert not note.locator('.rel-mini').count() and size('.lex strong')=='24px'
  assert db()==saved
  print('PASS link display modes, hidden hints still manageable, reload, unchanged records')
  settings();tap('关联提示');tap('恢复本组默认')
  assert size('.rel-mini',note)=='10px' and size('.lex strong')=='24px'
  tap('英语词卡');tap('恢复本组默认');tap('关闭')
  assert size('.lex strong')=='20px' and word.locator('.lex-context').is_hidden()
  t.set_viewport_size({'width':360,'height':760});wait(460)
  settings();change('单词字号','24');change('释义字号','18');change('原文例句','full')
  assert q('.display-ui').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  tap('关闭')
  assert word.locator('.lex').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  assert db()==saved
  assert not errors,errors
  print('PASS independent resets, narrow screen, no note edits')
  c.close();raise SystemExit(0)
 if os.getenv('WORD'):
  assert q('.dock button').count()==6
  mark(True);assert not q('.markMenu').get_by_text('＋单词',exact=True).count()
  mark(False);tap('＋单词')
  word=card('vocabulary')
  assert word.locator('.lex strong').inner_text()=='MMIO'
  assert '内存映射' in word.locator('.lex-meaning').inner_text()
  assert word.locator('.lex small').is_hidden()
  assert word.locator('.lex .rel-mini').inner_text()=='1'
  assert word.locator('.lex small').count()==0
  assert word.locator('.dictionary-link').inner_text()=='剑桥'
  assert word.locator('.lex small').is_hidden()
  assert len(marks())==1
  assert db()[-1]['extensions']['relatedIds']==[db()[0]['id']]
  mark(False);tap('＋单词')
  assert len(db())==2
  word.locator('.lex-more').click();wait()
  tap('遮住释义');assert word.locator('.lex-meaning').is_hidden()
  tap('查看释义');assert word.locator('.lex-meaning').is_visible()
  print('PASS vocabulary context, same highlight, reveal, deduplication')
  t.evaluate("""()=>{window.spoken=[];Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:'en-US',localService:true},{lang:'en-GB',localService:true}],cancel(){},speak(u){spoken.push([u.text,u.lang]);u.onend()}}})}""")
  tap('▶ 美');tap('▶ 英');assert t.evaluate('spoken')==[['MMIO','en-US'],['MMIO','en-GB']]
  word.locator('.lex-meaning').click();q('textarea').fill('Memory-mapped I/O 测试');tap('完成')
  t.reload();wait(480)
  assert word.locator('.lex-meaning').inner_text()=='Memory-mapped I/O 测试'
  toggle('英文发音');tap('关闭')
  assert not word.locator('.lex-head button').count()
  assert word.locator('.lex a').get_attribute('href').endswith('q=MMIO')
  toggle('英语单词卡');tap('关闭');mark(False)
  assert not q('.markMenu').get_by_text('＋单词',exact=True).count() and not word.count()
  toggle('英语单词卡');tap('关闭');assert '测试' in word.inner_text()
  t.set_viewport_size({'width':390,'height':830});wait(450)
  a.evaluate("""n=>{let x,w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);while(x=w.nextNode()){let i=x.data.indexOf("MMIO");if(i<0)continue;let r=new Range();r.setStart(x,i+1);r.setEnd(x,i+4);let s=getSelection();s.removeAllRanges();s.addRange(r);n.dispatchEvent(new PointerEvent('pointerup',{button:0,bubbles:true}));break}}""")
  wait();tap('＋单词')
  blank=q('.lex').filter(has_text='MIO').filter(has_text='点此填写释义')
  blank.locator('.lex-meaning').click();tap('完成')
  assert blank.count()==1
  assert blank.bounding_box()['width']<391
  print('PASS narrow screen, unknown term survives closing a blank definition')
  assert not errors,errors
  print('PASS speech invocation (mock voices), edit, reload, independent modules')
  c.close();raise SystemExit(0)
 if os.getenv('CODE41'):
  mark(False);tap('＋代码')
  code=card('code');inp=code.locator('textarea')
  def height():return code.locator('[data-viewport]').bounding_box()['height']
  def resize(h,dy):
   old=height()
   drag(code.locator(h),0,dy)
   assert abs(height()-old-dy)<2,(old,height(),dy)
  inp.fill('int a;');resize('.tail-height',104);resize('.se',38)
  code.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})");wait();resize('.sw',-52)
  final=height();old=code.bounding_box()['y']
  drag(code.locator('.tail-move'),0,48)
  assert abs(code.bounding_box()['y']-old-48)<2
  assert inp.input_value()=='int a;'
  inp.fill('int b;');wait(600);assert height()==final
  tap('完成');assert abs(height()-final)<1
  resize('.tail-height',-23);final=height()
  t.reload();wait(470);assert abs(height()-final)<1
  code.locator('.src').click();wait();assert abs(height()-final)<1
  code.locator('.tail-height').dblclick();wait();assert height()<final
  print('PASS bottom, both lower corners, drag in edit mode, save, reload, auto reset')
  inp.fill('');inp.press_sequentially('pri')
  assert q('.assist button').first.inner_text()=='printf'
  inp.press('Tab');assert inp.input_value()=='printf',inp.input_value()
  inp.press('Control+z');wait(120);assert inp.input_value()=='pri',inp.input_value()
  inp.press('End');inp.press('Control+Space');assert q('.assist').is_visible();inp.press('ArrowDown');inp.press('Tab')
  assert inp.input_value()=='printf("");',inp.input_value()
  inp.press_sequentially('x');assert inp.input_value()=='printf("x");'
  inp.fill('');inp.press_sequentially('alw');inp.press('Escape');assert inp.is_visible() and q('.assist').is_hidden()
  code.locator('select').select_option('sv');inp.fill('');inp.press_sequentially('always_f')
  q('.assist').get_by_text('always_ff …',exact=True).click()
  assert 'always_ff @(posedge clk) begin' in inp.input_value(),inp.input_value()
  inp.press_sequentially('value');assert '\n    value\nend' in inp.input_value()
  tap('完成');assert code.locator('select').input_value()=='sv'
  print('PASS Ctrl+Space, keyboard and mouse completion, cursor position, native undo, language')
  code.locator('.src').click();inp.fill('');inp.press_sequentially('  ');inp.press('Tab');assert inp.input_value()=='  \t'
  inp.fill('logic local_value;\n');inp.press_sequentially('loc');inp.press('Tab');assert inp.input_value().endswith('local_value')
  code.locator('select').select_option('plain');inp.fill('');inp.press_sequentially('pri');assert q('.assist').is_hidden()
  tap('完成');toggle('代码补全');tap('关闭');code.locator('.src').click()
  inp.fill('');inp.press_sequentially('pri');inp.press('Tab')
  assert inp.input_value()=='pri\t' and q('.assist').count()==0
  assert not errors,errors
  print('PASS local names, regular Tab, plain text, disable suggestions')
  c.close();raise SystemExit(0)
 if os.getenv('WORKBENCH'):
  assert q('.dock button').count()==6
  assert q('.dock button').all_inner_texts()==['＋ 添加','画笔','留白','索引','↶','更多']
  def pointAtA():
   a.hover(position={'x':54,'y':12});wait(110);q('.add-handle').click();wait(110)
   assert 'RISC-V' in q('.add-target').inner_text()
  pointAtA();q('.add-grid').get_by_text('代码',exact=True).click();wait()
  q('textarea').fill('uint32_t val = 0;');tap('完成')
  assert '对于RISC-V' in db()[-1]['anchor']['q']
  tap('↶');wait();assert not card('code').count()
  t.keyboard.press('Alt+/');wait()
  q('.panel input').fill('重做');t.keyboard.press('Enter');wait()
  assert card('code').locator('.src').inner_text()=='uint32_t val = 0;'
  code=card('code')
  code.locator('.head').get_by_text('编辑').click()
  q('textarea').fill('int a;');wait(650)
  q('textarea').fill('int b;');wait(650);tap('完成')
  tap('↶');wait();assert code.locator('.src').inner_text()=='uint32_t val = 0;'
  print('PASS short toolbar, paragraph target, session undo and command search')
  mark(False)
  paste("assign value = 8'hf3;")
  assert len(marks())==1 and marks()[0][1]=='MMIO'
  assert db()[-1]['kind']=='code' and db()[-1]['extensions']['relatedIds']
  assert 'MMIO' in q('.rel-count').first.get_attribute('title')
  clip=base64.b64encode(a.screenshot()).decode()
  mark(False);paste(clip,True)
  assert len(marks())==1 and db()[-1]['kind']=='image' and db()[-1]['extensions']['relatedIds']==db()[-2]['extensions']['relatedIds']
  mark(False);q('.markMenu').get_by_text('＋文字').click();wait()
  q('textarea').fill('读设备寄存器');tap('完成')
  assert len(marks())==1 and db()[-1]['kind']=='text' and db()[-1]['extensions']['relatedIds']==db()[-2]['extensions']['relatedIds']
  print('PASS selection plus paste for code/image, linked text, no duplicated highlights')
  tap('＋ 添加');assert q('.add-pop').is_visible()
  t.keyboard.press('Escape');assert not q('.add-pop').is_visible()
  tap('画笔')
  ox=a.bounding_box()['x']+38;oy=a.bounding_box()['y']+18
  t.mouse.move(ox,oy);t.mouse.down();t.mouse.move(ox+150,oy+35,steps=9);t.mouse.up()
  assert q('.palette strong').inner_text()=='正文笔'
  tap('完成手绘');wait()
  assert q('.on-article .ink-art').count()==1
  tap('画笔')
  t.mouse.move(440,oy);t.mouse.down();t.mouse.move(538,oy+15,steps=9);t.mouse.up()
  assert q('.palette strong').inner_text()=='页边笔'
  tap('完成手绘');wait()
  assert q('.ink-art').count()==2 and q('.on-article .ink-art').count()==1
  print('PASS first-stroke placement')
  toggle('手写绘图');assert not q('.dock').get_by_text('画笔').count()
  toggle('手写绘图');toggle('代码块');tap('关闭')
  tap('＋ 添加');assert not q('.add-grid').get_by_text('代码').count()
  t.keyboard.press('Escape');toggle('代码块');tap('关闭')
  t.set_viewport_size({'width':390,'height':830});wait(450)
  rect=q('.dock').bounding_box();assert rect['x']>0 and rect['height']<72,rect
  tap('＋ 添加');tap('换段落');a.click(position={'x':15,'y':10});wait()
  assert '对于RISC-V' in q('.add-target').inner_text()
  q('.add-grid').get_by_text('文字',exact=True).click();wait()
  q('textarea').fill('短屏手动测试');tap('完成')
  assert not errors,errors
  print('PASS optional commands and compact viewport')
  c.close();raise SystemExit(0)
 if os.getenv('PAPER'):
  def bb(e):return e.bounding_box()
  def lined(p):return bb(p)['y']-bb(a)['y']
  def pen(x,y,dx,dy):
   t.mouse.move(x,y);t.mouse.down();t.mouse.move(x+dx,y+dy,steps=15);t.mouse.up()
  def start_draw(label):
   tap(label);wait(170)
  def finish_draw():
   tap('完成手绘');wait(350)
  nxt=t.locator('p').filter(has_text='关于设备').first
  diff=lined(nxt)
  mark(False);q('[aria-label="黄色"]').click();wait()
  ox=bb(a)['x']+95;oy=bb(a)['y']+13
  start_draw('正文笔');pen(ox,oy,166,7);finish_draw()
  overlay=q('.on-article .ink-art')
  def firstpt(art):return art.locator('polyline').first.evaluate('n=>{let p=n.points.getItem(0).matrixTransform(n.getScreenCTM());return [p.x,p.y]}')
  x1,y1=firstpt(overlay)
  assert abs(x1-ox)<3 and abs(y1-oy)<3,((x1,y1),(ox,oy))
  t.mouse.dblclick(x1+5,y1+0.2);wait();tap('取消')
  print('PASS central drawing original position and reopen')
  a.hover(position={'x':62,'y':10});wait(150);q('.add-handle').click();q('.add-grid').get_by_text('插入留白').click();wait(450)
  paper=q('.paper')
  assert paper.count()==1 and lined(nxt)>diff+305,(lined(nxt),diff)
  assert len(marks())==1 and marks()[0][1]=='MMIO'
  def action(label):paper.get_by_text(label,exact=True).click();wait(340)
  prev=bb(paper)['height'];action('加高');assert bb(paper)['height']>prev+140
  action('缩短');assert abs(bb(paper)['height']-prev)<2
  action('＋代码')
  src="int value = 1;\n\treturn value;"
  q('textarea').fill(src);tap('完成');wait()
  code=card('code')
  assert code.locator('.src').text_content()==src
  def inside(e):
   x=bb(e);z=bb(paper)
   assert x['x']>=z['x']-1 and x['x']+x['width']<=z['x']+z['width']+1 and x['y']>=z['y'] and x['y']+x['height']<=z['y']+z['height']+1,(x,z)
  inside(code)
  x=bb(code);drag(code.locator('.move'),60,23);wait()
  assert abs(bb(code)['x']-x['x']-60)<2 and abs(bb(code)['y']-x['y']-23)<2
  clip=base64.b64encode(a.screenshot()).decode()
  z=bb(paper)
  t.mouse.move(z['x']+z['width']*.78,z['y']+225)
  paste(clip,True);wait();img=card('image')
  inside(img)
  z=bb(paper);t.mouse.dblclick(z['x']+50,z['y']+225);q('textarea').fill('段间笔记');tap('完成');wait()
  inside(card('text'))
  print('PASS true vertical gap, resize, move, paste image, double-click text')
  z=bb(paper)
  dx=z['x']+z['width']+105-bb(img)['x']
  drag(img.locator('img'),dx,0)
  assert 'in-region' not in img.get_attribute('class')
  def moveTo(el,x,y):
   r=bb(el); drag(el,x-r['x']-r['width']/2,y-r['y']-r['height']/2)
  moveTo(img.locator('img'),z['x']+z['width']*.72,z['y']+228)
  assert 'in-region' in img.get_attribute('class')
  inside(img)
  print('PASS drag out and back into space')

  action('加高');action('手写');z=bb(paper)
  pen(z['x']+58,z['y']+327,123,58);finish_draw()
  inline=q('.in-region .ink-art');inside(inline)
  frozen=db()
  action('收起')
  assert not inline.is_visible() and overlay.is_visible()
  action('展开');inside(inline)
  assert [n for n in db() if n['kind']!='space']==[n for n in frozen if n['kind']!='space']
  print('PASS folding a region keeps article ink visible and preserves child drawings')
  assert inline.locator('polyline').count()==1
  action('＋代码')
  q('textarea').fill('int a;\n'*40);tap('完成');wait(550)
  assert bb(paper)['height']>550
  assert bb(nxt)['y']>=bb(paper)['y']+bb(paper)['height']
  tall=bb(paper)['height']
  action('加高')
  assert abs(bb(paper)['height']-tall-160)<2,(tall,bb(paper)['height'])
  action('缩短');assert abs(bb(paper)['height']-tall)<2
  print('PASS handwriting inside gap, grow to fit tall code and add visible space')
  t.evaluate('scrollBy(0,350)');wait(520);inside(img)
  t.reload();wait(650)
  assert q('.in-region').count()==5 and len(marks())==1
  for e in q('.in-region').all():inside(e)
  assert abs(firstpt(overlay)[1]-bb(a)['y']-13)<3
  t.set_viewport_size({'width':760,'height':920});wait(650)
  for e in q('.in-region').all():inside(e)
  t.set_viewport_size({'width':1890,'height':960});wait(660)
  print('PASS scroll reload, narrow viewport, restore')
  toggle('段间留白');assert not paper.count() and not q('.in-region').count() and q('.card').count()==6
  toggle('段间留白');assert paper.count()==1 and q('.in-region').count()==5
  toggle('手写绘图');assert paper.count()==1 and not paper.get_by_text('手写',exact=True).count()
  toggle('手写绘图');tap('关闭')
  tap('隐藏');wait();assert not paper.count() and abs(lined(nxt)-diff)<2
  tap('显示');wait();assert q('.in-region').count()==5
  action('移除留白');assert not paper.count() and q('.card').count()==6
  tap('↶');wait();assert paper.count()==1 and q('.in-region').count()==5
  print('PASS independent toggles, hide/show, non-destructive removal, undo')
  tap('模块')
  with t.expect_download() as file:tap('导出备份')
  t.evaluate('localStorage.clear()');t.reload();wait(500);tap('模块')
  q('.panel input[type=file]').set_input_files(str(file.value.path()));wait(630)
  tap('关闭');assert q('.in-region').count()==5 and paper.count()==1 and overlay.count()==1
  assert not errors,errors
  print('PASS backup restoration')
  c.close();raise SystemExit(0)
 if os.getenv('RELATIONS'):
  mark(False)
  q('.markMenu').get_by_text('＋代码',exact=True).click();wait()
  assert len(marks())==1 and marks()[0][1]=='MMIO'
  code=card('code')
  txt="uint32_t addr = 0xa0000048;\n\treturn addr;"
  q('textarea').fill(txt);tap('完成')
  assert code.locator('.src').text_content()==txt
  assert 'MMIO' in code.locator('.rel-count').get_attribute('title')
  start=code.bounding_box()
  drag(code.locator('.move'),-20,115)
  moved=code.bounding_box()
  assert abs(moved['y']-start['y']-115)<2,(start,moved)
  code.locator('.head').get_by_text('编辑').click()
  assert q('textarea').input_value()==txt
  q('textarea').fill(txt+' // time')
  before=code.bounding_box(); prevScroll=t.evaluate('scrollY')
  drag(code.locator('.code-move'),0,42)
  assert abs(code.bounding_box()['y']-before['y']-42)<2,(before,code.bounding_box(),prevScroll,t.evaluate('scrollY'))
  tap('完成')
  assert code.locator('.src').text_content()==txt+' // time'
  code.locator('.src').click();q('textarea').fill(txt);t.keyboard.press('Control+Enter');wait()
  assert code.locator('.src').text_content()==txt
  print('PASS add from selection, header drag, drag while editing, single click, edit and save')
  old=code.bounding_box();originalOffset=old['y']-a.bounding_box()['y'];t.reload();wait(550)
  assert abs(originalOffset-(code.bounding_box()['y']-a.bounding_box()['y']))<2
  assert 'MMIO' in code.locator('.rel-count').get_attribute('title')
  clip=a.screenshot()
  mark(False)
  with t.expect_file_chooser() as chooser:q('.markMenu').get_by_text('＋图片',exact=True).click()
  chooser.value.set_files({'name':'wave.png','mimeType':'image/png','buffer':clip});wait(540)
  img=card('image')
  assert 'MMIO' in img.locator('.rel-count').get_attribute('title')
  assert len(marks())==1
  mark(False);q('.rel-open').click();wait()
  assert q('.panel .rel-item').count()==2
  q('.panel .rel-jump').filter(has_text='wave.png').click();wait()
  assert 'focus' in img.get_attribute('class')
  img.locator('.rel-count').click();wait()
  q('.panel .rel-item').filter(has_text='代码块').locator('.rel-add').click();wait()
  assert code.locator('.rel-count').text_content()=='2'
  assert img.locator('.rel-count').text_content()=='2'
  q('.panel .rel-item').filter(has_text='代码块').get_by_text('解除').click();wait()
  assert code.locator('.rel-count').text_content()=='1'
  tap('关闭')
  code.hover();code.locator('.rel-mini').click(modifiers=['Shift']);wait(270)
  assert t.evaluate("CSS.highlights.has('ysyx-focus-range')") and not q('.panel').is_visible()
  wait(1440)
  mark(False);q('.rel-open').click();wait();paste(base64.b64encode(clip).decode(),True)
  assert q('.card[data-kind=image]').count()==2
  mark(False);assert q('.rel-open').inner_text()=='关联 3'
  tap('移除');assert not marks() and q('.card').count()==3
  assert q('.rel-count').count()==0
  t.keyboard.press('Control+z');wait();assert q('.rel-count').count()==3
  print('PASS attach file, paste, two-way links, unlink, remove/restore, jump')
  toggle('笔记关联');assert q('.rel-count').count()==0
  toggle('笔记关联');assert q('.rel-count').count()==3
  tap('关闭')
  t.set_viewport_size({'width':930,'height':920});wait(530)
  code.scroll_into_view_if_needed();wait()
  def relative():return code.bounding_box()['y']-a.bounding_box()['y']
  offset=relative()
  drag(code.locator('.move'),16,-65);wait()
  assert abs(relative()-offset+65)<2,(offset,relative())
  code.locator('.head').get_by_text('编辑').click()
  q('textarea').fill(txt+'  ');tap('完成')
  assert code.locator('.src').text_content()==txt+'  '
  t.set_viewport_size({'width':1890,'height':960});wait(530)
  t.evaluate('scrollTo(0,0)');wait(530)
  assert abs(relative()-originalOffset)<2,(relative(),originalOffset)
  print('PASS compact drag, edit and wide position')
  tap('模块')
  with t.expect_download() as file:tap('导出备份')
  t.evaluate('localStorage.clear()');t.reload();wait(500);tap('模块')
  q('.panel input[type=file]').set_input_files(str(file.value.path()));wait(550)
  tap('关闭')
  assert q('.rel-count').count()==3 and len(marks())==1
  assert code.locator('.src').text_content()==txt+'  '
  assert not errors,errors
  print('PASS backup and restore relationships')
  c.close()
  raise SystemExit(0)
 mark(False);q('[aria-label="黄色"]').click();wait()
 assert marks()[0][1]=='MMIO',marks()
 mark(False);q('[aria-label="绿色"]').click();wait()
 assert len(marks())==1 and marks()[0][0].endswith('1')
 mark(True);q('[aria-label="蓝色"]').click();wait()
 assert len(marks())==2 and '关于设备' in marks()[1][1],marks()
 t.reload();wait();assert len(marks())==2
 mark(False);tap('移除');assert len(marks())==1
 t.keyboard.press('Control+z');wait();assert len(marks())==2
 print('PASS range, cross-block, recolor, restore, undo')
 t.mouse.dblclick(430,y);q('textarea').fill('第一条 MMIO 笔记');tap('完成');assert db()[-1]['payload']['text'].startswith('第一')
 t.mouse.move(1510,y)
 s="uint32_t value = 0x80000000;\n\treturn value;\n"
 paste(s)
 assert card('code').locator('.src').text_content()==s
 assert card('code').locator('.tok').count()>0
 tap('复制');assert t.evaluate('copied')==s
 card('code').locator('select').select_option('cpp');wait()
 toggle('语法高亮');assert q('.tok').count()==0 and q('.src').text_content()==s
 toggle('语法高亮');assert q('.tok').count()>0
 toggle('原文高亮');assert not marks()
 toggle('原文高亮');assert len(marks())==2
 toggle('代码块');assert not q('.src').count()
 toggle('代码块');assert q('.src').text_content()==s
 tap('关闭')
 print('PASS code, clipboard, syntax fallback and module switches')
 for lang,sample in [('c','uint32_t a = 0xA0;'),('cpp','std::cout << 3;'),('verilog',"assign sum = 4'hf;"),('sv',"always_ff @(posedge clk) q <= 1'b1;"),('riscv','addi a0, zero, 1'),('makefile','all:\n\t@echo OK'),('python','def f():\n    return 1'),('bash','#!/bin/bash\necho "Hello"')]:
  t.mouse.move(1520,y+185)
  paste(sample)
  n=db()[-1];assert n['kind']=='code',(lang,n)
  box=q('[data-id="'+n['id']+'"]')
  assert box.locator('.tok').count()>0,lang
  box.get_by_text('复制',exact=True).click();assert t.evaluate('copied')==sample
  box.hover();card_tools(box).get_by_text('×',exact=True).click();wait(140)
 print('PASS 8 grammars and exact copy')

 t.mouse.move(1530,y+186)
 clip=base64.b64encode(a.screenshot()).decode();paste(clip,True)
 img=card('image').locator('img');img.wait_for();old=img.bounding_box()
 drag(img,10,35);assert abs(img.bounding_box()['y']-old['y']-35)<2
 drag(card('image').locator('.se'),24,0);assert img.bounding_box()['width']>old['width']
 def dy():return img.bounding_box()['y']-a.bounding_box()['y']
 before=dy();t.evaluate('scrollBy(0,900)');wait(470);assert abs(dy()-before)<1 and img.bounding_box()['y']<0
 t.evaluate('scrollTo(0,0)');wait(420);t.reload();img.wait_for();wait();assert abs(dy()-before)<1
 t.set_viewport_size({'width':930,'height':920});wait(520)
 assert img.bounding_box()['y']>a.bounding_box()['y']+a.bounding_box()['height']
 t.set_viewport_size({'width':1890,'height':960});wait(530);assert abs(dy()-before)<1
 print('PASS image, drag, resize, scroll, reload, narrow')
 tap('页边笔')
 for i in range(2):
  t.mouse.move(465,720+i*45);t.mouse.down();t.mouse.move(610,775+i*45,steps=12);t.mouse.up()
 tap('撤一笔');tap('重做');tap('完成手绘')
 art=q('.ink-art');art.wait_for();assert art.locator('polyline').count()==2
 art.hover();card('ink').get_by_text('编辑').click();wait();tap('橡皮')
 first=q('svg.links polyline').first.evaluate('n=>{let p=n.points.getItem(0).matrixTransform(n.getScreenCTM());return [p.x,p.y]}')
 t.mouse.click(*first);tap('完成手绘');wait();assert art.locator('polyline').count()==1
 toggle('手写绘图');assert not art.count()
 toggle('手写绘图');assert art.locator('polyline').count()==1
 tap('关闭');print('PASS ink persistence, eraser, reopen')
 u=tab()
 for z in (u,t):q('.content',z).first.click()
 q('textarea').fill('tab A');wait(700)
 q('textarea',u).fill('tab B');wait(760)
 assert {'tab A','tab B'}<={n['payload'].get('text') for n in db()}
 for z in (u,t):tap('完成',z)
 u.close();print('PASS two tabs')
 tap('模块')
 with t.expect_download() as file:tap('导出备份')
 backup=json.loads(file.value.path().read_text());assert sum(1 for n in backup['records'] if not n['deletedAt'])==len(db())
 tap('关闭')
 a.evaluate("a=>a.textContent='原来的内容有改动'");wait(450)
 assert q('.dock .needs-review').count()
 t.reload();wait(520);img.hover();card('image').get_by_text('×',exact=True).click();wait();assert not img.count()
 tap('模块');tap('回收站');q('.panel .item').filter(has_text='shot.png').get_by_text('恢复').click();wait();assert img.count()
 t.evaluate('localStorage.clear()');t.reload();wait(400);tap('模块')
 q('.panel input[type=file]').set_input_files(str(file.value.path()));wait(600)
 assert len(db())==sum(1 for n in backup['records'] if not n['deletedAt']) and img.count()==1 and len(marks())==2
 tap('关闭');wait()
 e=q('.card[data-kind=text]').filter(has_text='tab A').first;e.hover();e.get_by_text('设置').click();tap('等待实验')
 assert e.locator('.pill').inner_text().startswith('等待实验')
 tap('索引');q('.panel input[type=search]').fill('tab');q('.panel select').nth(1).select_option(label='等待实验');assert q('.panel .name').count()==1
 tap('关闭')
 e.hover();e.get_by_text('设置').click();tap('重新关联段落');a.locator('xpath=following-sibling::p[1]').click();wait()
 assert any('关于设备' in n['anchor']['q'] for n in db() if n['kind']=='text')
 e.hover();e.get_by_text('设置').click();tap('历史版本');tap('恢复此版本')
 assert all('关于设备' not in n['anchor']['q'] for n in db() if n['kind']=='text')
 expected={n['id'] for n in db() if n['kind']!='highlight'}
 assert len(expected)==5
 t.evaluate("history.pushState({},'', '/docs/2407/d/4.html');document.querySelector('h1').textContent='D4'")
 wait(450);assert not q('.card').count() and not marks()
 t.evaluate("history.back()");wait(490);assert {e.get_attribute('data-id') for e in q('.card').all()}==expected and len(marks())==2
 print('PASS study, index, rebind, history, SPA')
 # Build a second reader without ink. Verify that it can import and export intact
 # attachments even when the owning module and its UI have been physically removed.
 import subprocess,shutil
 with tempfile.TemporaryDirectory(dir='.') as tmp:
  reduced=Path(tmp)
  shutil.copytree('src',reduced/'src')
  shutil.rmtree(reduced/'src/modules/ink')
  for f in ['build.mjs','manifest.json','package.json']:shutil.copy2(f,reduced/f)
  subprocess.run(['node','build.mjs'],cwd=reduced,check=True)
  full=init
  init=init.replace(mainScript,(reduced/D/'margin.js').read_text().replace('mode: "closed"','mode: "open"'))
  t.evaluate('localStorage.clear()')
  v=tab()
  assert not b('画笔',v).count()
  tap('模块',v)
  q('.panel input[type=file]',v).set_input_files(str(file.value.path()));wait(500)
  assert q('.card',v).count()==4
  with v.expect_download() as second:tap('导出备份',v)
  saved=json.loads(second.value.path().read_text())
  def strokes(pack):
   row=next(n for n in pack['records'] if n['kind']=='ink' and not n['deletedAt'])
   return (row['id'],pack['assets'][row['assetIds'][0]])
  assert strokes(saved)==strokes(backup)
  v.close();init=full
  t.evaluate('localStorage.clear()');t.reload();wait(450);tap('模块')
  q('.panel input[type=file]').set_input_files(str(second.value.path()));wait(500)
  tap('关闭');assert art.locator('polyline').count()==1
  art.dblclick();wait();tap('取消')
  print('PASS missing ink module: import, export, re-enable, edit')
 assert not errors,errors
 print('PASS orphan, recycle bin, atomic import/export')
 c.close()
