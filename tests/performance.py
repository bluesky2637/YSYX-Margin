"""Reproducible CDP trace on a local D5 copy. Disposable data and mocked extension APIs.
Run from source with CHROMIUM_SHELL, D5_HTML, D5_CSS. Optional EXT points at a prior build.
"""
import os, json, time, statistics, gzip, tempfile, re
from pathlib import Path
from playwright.sync_api import sync_playwright
D=Path(os.getenv('EXT','dist/YSYX-Margin'))
html=re.sub(r'<script\b.*?</script>|<link[^>]*(?:modulepreload|preload)[^>]*>','',Path(os.environ['D5_HTML']).read_text(),flags=re.S)
stub="""
let listener,state={},changes=[]
const chrome={runtime:{id:'ext',onMessage:{addListener:f=>listener=f},getURL:p=>location.origin+'/'+p},
 storage:{local:{
 get:async k=>structuredClone(k===null?state:Object.fromEntries([k].flat().filter(v=>Object.hasOwn(state,v)).map(v=>[v,state[v]]))),
 getKeys:async()=>Object.keys(state),
 set:async values=>{
   Object.assign(state,structuredClone(values))
   const delta=Object.fromEntries(Object.entries(values).map(([k,newValue])=>[k,{newValue}]))
   changes.forEach(f=>f(delta,'local'))
   self.postMessage({delta})
 }
 },onChanged:{addListener:f=>changes.push(f)}}}
self.onmessage=({data:{i,op,m}})=>{
 const reply=r=>postMessage({i,r})
 if(op==='send')listener(m,{id:'ext',url:'https://ysyx.oscc.cc/docs/2407/d/5.html'},reply)
 else chrome.storage.local[op](m).then(reply)
};
"""
bridge="""
const worker=new Worker('/worker.js'),listeners=new Set(), jobs=new Map()
let count=0
worker.onmessage=({data:{i,r,delta}})=>{
 if(delta)return listeners.forEach(f=>f(delta,'local'))
 jobs.get(i)(r);jobs.delete(i)
};
worker.onerror=e=>console.error(e.message,e.lineno)
const rpc=(op,m)=>new Promise(ok=>{jobs.set(++count,ok);worker.postMessage({op,m,i:count})})
const chrome=window.stub={runtime:{id:'ext',onMessage:{addListener(){},removeListener(){}},sendMessage:m=>rpc('send',m),getURL:p=>location.origin+'/'+p},
 storage:{local:{get:m=>rpc('get',m),set:m=>rpc('set',m),getKeys:()=>rpc('getKeys')},
 onChanged:{addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f)}}}
window.longTasks=[]
new PerformanceObserver(l=>longTasks.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({entryTypes:['longtask']});
"""
def route(r):
 if r.request.url.endswith('/worker.js'):r.fulfill(body=stub+(D/'worker.js').read_text(),content_type='application/javascript')
 elif r.request.resource_type=='document':r.fulfill(body=html,content_type='text/html; charset=utf-8')
 elif r.request.resource_type=='stylesheet' and 'style.' in r.request.url:r.fulfill(path=os.environ['D5_CSS'],content_type='text/css')
 else:r.fulfill(status=200,body='')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_SHELL'),args=['--no-sandbox'])
 t=browser.new_page(viewport={'width':1440,'height':850})
 t.set_default_timeout(8000)
 t.route('**/*',route)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)))
 t.on('console',lambda m: print('console',m.text[:160]) if m.type=='error' else None)
 t.goto('https://ysyx.oscc.cc/docs/2407/d/5.html')
 t.add_script_tag(content='(()=>{'+bridge+(D/'margin.js').read_text().replace('mode: "closed"','mode: "open"')+'})();')
 q=lambda s:t.locator('ysyx-margins '+s)
 wait=t.wait_for_timeout
 a=t.locator('p').filter(has_text='我们知道RISC-V处理器通过MMIO访问外设').first
 a.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
 wait(420)
 assert not errors,errors
 q('.dock').get_by_text('留白',exact=True).click()
 a.click(position={'x':13,'y':8})
 wait(470)
 t.keyboard.insert_text('内存访问')
 wait(750)
 cdp=t.context.new_cdp_session(t)
 cdp.send('Performance.enable')
 def metrics():
  cdp.send('HeapProfiler.collectGarbage')
  m={d['name']:d['value'] for d in cdp.send('Performance.getMetrics')['metrics']}
  return dict(editors=q('.write-body[contenteditable=true]').count(),heapMiB=round(m['JSHeapUsedSize']/1048576,2),nodes=m['Nodes'],listeners=m['JSEventListeners'])
 print('initial',metrics())
 events=[]
 cdp.on('Tracing.dataCollected', lambda data:events.extend(data['value']))
 done=[]
 cdp.on('Tracing.tracingComplete',lambda _:done.append(True))
 cdp.send('Tracing.start',dict(categories='devtools.timeline,blink.user_timing,v8.execute,disabled-by-default-v8.cpu_profiler',transferMode='ReportEvents'))
 t.evaluate("""async()=>{
   window.longTasks=[]
   const api=stub.storage.local
   const n=Object.values(await api.get(null)).find(x=>x.kind==='space')
   window.primary=n.id
   const batch={}
   for(let i=1;i<=1259;i++){
     const id='perf'+i,other=i>=60
     const text='笔记'+i+' 访存地址与 PC 寄存器。'.repeat(other?70:5)
     batch['margin7:r:'+id]={...n,id,page:other?'/docs/2407/d/6.html':n.page,summary:'笔记'+i,
       payload:{...n.payload,text,doc:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text}]}]}}}
   }
   performance.mark('load')
   await api.set(batch)
 }""")
 wait(1900)
 print('loaded',metrics(),'longTasks',t.evaluate('longTasks.slice(-12)'))
 ed=q('.paper[data-id="'+t.evaluate('primary')+'"] .write-body')
 ed.click()
 t.keyboard.press('End')
 wait(350)
 t.evaluate("longTasks=[];performance.mark('ime')")
 times=[]
 for i in range(30):
  start=time.perf_counter()
  cdp.send('Input.imeSetComposition',dict(text='zhong',selectionStart=5,selectionEnd=5))
  cdp.send('Input.insertText',dict(text='中'))
  times.append((time.perf_counter()-start)*1000)
 wait(800)
 assert '中'*30 in ed.text_content()
 assert '中'*30 in t.evaluate("async()=> (await stub.storage.local.get('margin7:r:'+primary))['margin7:r:'+primary].payload.text")
 print('IME median,p95,peak ms',[round(i,1) for i in (statistics.median(times),sorted(times)[28],max(times))],'longTasks',t.evaluate('longTasks.slice(-12)'))
 t.evaluate("longTasks=[];performance.mark('index')")
 q('.dock').get_by_text('索引',exact=True).click()
 search=q('.panel input[type=search]')
 search.fill('笔记1259')
 t.wait_for_function("""()=>document.querySelector('ysyx-margins').shadowRoot.querySelector('.panel .name')?.textContent==='笔记1259'""")
 wait(200)
 print('index longTasks',t.evaluate('longTasks.slice(-12)'))
 q('.panel').get_by_text('关闭',exact=True).first.click()
 wait(300)
 paper=q('.paper[data-id="'+t.evaluate('primary')+'"]')
 t.evaluate("performance.mark('scroll')")
 q('.paper[data-id="perf35"]').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
 wait(1200)
 print('scrolled',metrics())
 t.evaluate("performance.mark('return')")
 paper.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
 wait(1100)
 print('returned',metrics())
 assert '中'*30 in ed.text_content()
 cdp.send('Tracing.end')
 for _ in range(100):
  if done:break
  wait(50)
 assert done and not errors,errors
 if os.getenv('TRACE'):
  with gzip.open(os.environ['TRACE'],'wt') as out:json.dump({'traceEvents':events},out)
 print('trace events',len(events))
 browser.close()
