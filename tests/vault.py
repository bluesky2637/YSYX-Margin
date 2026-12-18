"""Exercise release bundles with real IndexedDB, FileSystem handles and OPFS.
The extension messaging bridge, permission outcomes and folder chooser are simulated.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,base64,zipfile
D=Path('dist/YSYX-Margin')
origin='https://margin.test'
photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
stroke='[{"points":[[20,30],[60,70]],"color":"#099977","width":3}]'
def note(k,kind,assets,payload):
 return dict(id=k,kind=kind,page='/docs/2407/d/5.html',revision=2,updatedAt=1200,schemaVersion=1,
  anchor=dict(type='block',head='追踪',title='第五讲',q='内存访问'),summary='访存追踪 '+k,
  layout=dict(side='right',width=360,dx=0,dy=0),assetIds=assets,payload=payload,extensions={},deletedAt=0,conflict=False)
def payload(s):
 return dict(writing=True,title='内存访问',text=s,doc=dict(type='doc',content=[
  dict(type='heading',attrs={'level':2},content=[dict(type='text',text=s)]),
  dict(type='codeBlock',attrs=dict(language='c'),content=[dict(type='text',text='int counter = 7;')]),
  dict(type='image',attrs=dict(src='local:dd65cac6-827a-433f-9852-51cbcbda9f19',alt='原图',width=96))]))
a=note('one','space',['pic'],payload('一条旧笔记'))
old={'margin7:r:one':a,'margin7:a:pic':photo,'margin7:r:two':note('two','ink',['stroke'],{'count':1}),
 'margin7:a:stroke':stroke,'margin7:display:highlight:pattern':'wavy','margin7:off':['speech'],
 'margin7:r:trash':dict(note('trash','recall',[],{'word':'MMIO','text':'设备映射'}),deletedAt=1288)}
stub="""
const url='chrome-extension://margin/'
let state=SEED, listener, installed, launches=0, changes=[], denied=false, inject=false, hold=false, unlock
const hooks={addListener(){}}
const permission=FileSystemHandle.prototype.queryPermission
FileSystemHandle.prototype.queryPermission=function(arg){return denied?Promise.resolve('denied'):permission.call(this,arg)}
const writable=FileSystemFileHandle.prototype.createWritable
FileSystemFileHandle.prototype.createWritable=function(...args){
 if(hold&&this.name==='index.json'){
   hold=false
   return new Promise(ok=>{unlock=()=>{unlock=null;ok(writable.apply(this,args))}})
 }
 if(inject&&this.name===(inject===true?'index.json':inject))throw Error('test interruption')
 return writable.apply(this,args)
}
self.chrome={
 runtime:{id:'margin',getURL:path=>url+path,onMessage:{addListener:f=>listener=f},onStartup:hooks,onInstalled:{addListener:f=>installed=f},openOptionsPage:async()=>{launches++},getManifest:()=>({version:"7.4.1"})},
 storage:{onChanged:{addListener:f=>changes.push(f)},local:{
   get:async keys=>structuredClone(keys===null?state:Object.fromEntries([keys].flat().filter(k=>Object.hasOwn(state,k)).map(k=>[k,state[k]]))),
   set:async obj=>{Object.assign(state,structuredClone(obj));for(const f of changes)f(Object.fromEntries(Object.entries(obj).map(([k,newValue])=>[k,{newValue}])),'local');self.postMessage({storage:obj})},
   getKeys:async()=>Object.keys(state)
 }},
 alarms:{onAlarm:hooks,get:async()=>true,create:async()=>{},clear:async()=>{}}
}
self.onmessage=({data:{i,m,admin}})=>{
 const done=r=>self.postMessage({i,r})
 if(m.op==='install'){installed({reason:m.reason,previousVersion:'7.3.0'});return done({data:true})}
 if(m.op==='opens')return done({data:launches})
 if(m.op==='hold'){hold=true;return done({data:true})}
 if(m.op==='waiting')return done({data:!!unlock})
 if(m.op==='release'){unlock?.();return done({data:true})}
 if(m.op==='state')return done({data:state})
 if(m.op==='deny'){denied=m.value;return done({data:true})}
 if(m.op==='interrupt'){inject=m.value;return done({data:true})}
 const sender={id:'margin',url:admin?url+'storage.html':'https://ysyx.oscc.cc/docs/2407/d/5.html'}
 if(!listener(m,sender,done))done({error:'unsupported'})
}
"""
init="""
let seq=0, queue=new Map()
const worker=new Worker('/worker.js')
worker.onerror=e=>{console.error('worker',e.message,e.lineno);window.failure=e.message}
worker.onmessage=({data:{i,r,storage}})=>{if(storage)return window.notifyStorage?.(storage);queue.get(i)(r);queue.delete(i)}
window.rpc=(m,admin=false)=>new Promise(ok=>{queue.set(++seq,ok);worker.postMessage({i:seq,m,admin})})
window.chrome??={};window.chrome.runtime={sendMessage:m=>rpc(m,true)}
window.showDirectoryPicker=async()=>await (await navigator.storage.getDirectory()).getDirectoryHandle('backup',{create:true})
window.root=async()=>await (await showDirectoryPicker()).getDirectoryHandle('YSYX-Notes')
window.file=async path=>{let h=await root(),parts=path.split('/');if(parts.length===2)h=await h.getDirectoryHandle(parts.shift());return h.getFileHandle(parts[0])}
window.read=async path=>(await (await file(path)).getFile()).text()
window.loadIndex=async()=>JSON.parse(await read('index.json')).index
window.stopVault=()=>worker.terminate()
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_SHELL'),args=['--no-sandbox'])
 c=b.new_context(accept_downloads=True)
 seed=old
 def route(r):
  name=r.request.url.split('/')[-1]
  if name=='worker.js':r.fulfill(content_type='application/javascript',body=stub.replace('SEED',json.dumps(seed))+'\n'+(D/'worker.js').read_text())
  elif name in ['storage.js','storage.html','storage.css','archive.js']:r.fulfill(path=D/name)
  elif name=='empty':r.fulfill(body='<html></html>',content_type='text/html')
  else:r.fulfill(status=404,body='not found')
 c.route('**/*',route)
 errors=[]
 def open_options():
  t=c.new_page()
  t.set_default_timeout(9000)
  t.add_init_script(init)
  t.on('console',lambda msg:print('console',msg.text[:200]) if msg.type=='error' else None)
  t.on('pageerror',lambda e:errors.append(str(e)) or print('error',str(e)[:270]))
  t.on('dialog',lambda d:d.accept())
  t.goto(origin+'/storage.html')
  t.wait_for_function("window.failure||document.querySelector('#count').textContent!=='—'")
  assert not t.evaluate('window.failure')
  return t
 def run(op,admin=False,**fields):
  r=t.evaluate("([m,adm])=>rpc(m,adm)",[dict(op=op,**fields),admin])
  assert not r.get('error'),r
  return r.get('data')
 def click(button):
  t.locator('#'+button).click()
  t.wait_for_function("!document.querySelector('#pick').disabled")
  print(t.locator('#feedback').inner_text())
 def reset():
  global seed,t
  seed={}
  t.evaluate('stopVault()')
  t.close()
  clear=c.new_page()
  clear.goto(origin+'/empty')
  clear.evaluate("""()=>new Promise((ok,no)=>{const req=indexedDB.deleteDatabase('YSYX-Margin');req.onerror=()=>no(req.error);req.onsuccess=()=>ok()})""")
  clear.close()
  t=open_options()
  assert run('vault.status',True)['count']==0
 t=open_options()
 assert run('vault.status',True)['count']==3
 assert run('storage.asset',id='pic')==photo
 assert run('vault.status',True)['locked']
 for op in ['create','patch','restore']:
  r=t.evaluate("op=>rpc({op})",op)
  assert '选择笔记目录' in r.get('error',''),r
 assert run('storage.asset',id='pic')==photo and run('state')['margin7:r:one']==a
 print('PASS unbound folder rejects create, patch and import, preserves read-only access')
 assert run('index.query',query='旧笔记')==['one']
 print('PASS migration into Dexie including recycle bin')
 run('install',reason='install')
 t.wait_for_function("async ()=>(await rpc({op:'opens'})).data===1")
 assert run('opens')==1
 with t.expect_popup() as popup:
  t.evaluate("()=>{window.lecture=open('/empty')}")
 page=popup.value
 page.wait_for_load_state()
 page.set_default_timeout(6500)
 page.on('pageerror',lambda e:errors.append(str(e)) or print('UI error',str(e)[:180]))
 page.evaluate("""()=>{
  history.replaceState({},'', '/docs/2407/d/5.html')
  document.body.innerHTML='<main style="width:70%;margin:auto"><h1>第五讲</h1><p>内存访问</p><p>读写记录</p></main>'
  const listeners=[]
  const saved=async()=> (await opener.rpc({op:'state'})).data
  window.chrome??={}
  chrome.runtime={id:'margin',onMessage:{addListener(){},removeListener(){}},getURL:k=>location.origin+'/'+k,sendMessage:m=>opener.rpc(m)}
  chrome.storage={onChanged:{addListener:f=>listeners.push(f),removeListener(){}},local:{
    get:async keys=>{const s=await saved();return keys===null?s:Object.fromEntries([keys].flat().filter(k=>Object.hasOwn(s,k)).map(k=>[k,s[k]]))},
    getKeys:async()=>Object.keys(await saved()),set:async()=>{},remove:async()=>{}
  }}
  opener.notifyStorage=changes=>listeners.forEach(f=>f(Object.fromEntries(Object.entries(changes).map(([k,newValue])=>[k,{newValue}])),'local'))
 }""")
 page.add_script_tag(content=(D/'margin.js').read_text().replace('mode: "closed"','mode: "open"'))
 gate=page.locator('ysyx-margins .storage-gate')
 gate.wait_for()
 assert not page.locator('ysyx-margins .dock').count()
 page.set_viewport_size({'width':320,'height':440})
 assert gate.bounding_box()['width']<=290
 if os.getenv('QA_SCREEN'):page.screenshot(path='../vaultQA/lock741.png')
 gate.get_by_text('收起',exact=True).click()
 assert gate.get_by_text('只读 · 设置目录').is_visible()
 page.mouse.dblclick(12,110)
 gate.get_by_text('查看旧笔记').click()
 gate.locator('summary').filter(has_text='内存访问').first.click()
 gate.locator('.storage-text').first.wait_for()
 assert '一条旧笔记' in gate.inner_text()
 with page.expect_download() as exported_old:gate.get_by_text('导出备份').click()
 assert json.loads(exported_old.value.path().read_text())['assets']['pic']==photo
 gate.get_by_text('选择笔记目录').click()
 assert run('opens')==2
 print('PASS first-install prompt, narrow read-only view, double-click reminder, old notes and export')
 run('interrupt',value='README.md')
 click('pick')
 assert run('vault.status',True)['locked'] and gate.is_visible()
 assert t.evaluate("a=>rpc({op:'patch',base:a,patch:{summary:'no'}})",a).get('error')
 print('PASS failed first verification keeps gate closed')
 run('interrupt',value=False)
 click('now')
 print(run('vault.status',True))
 dock=page.locator('ysyx-margins .dock')
 dock.wait_for()
 assert not gate.count()
 run('install',reason='update')
 t.wait_for_timeout(250)
 assert run('opens')==2
 click('detach')
 gate.wait_for()
 assert not dock.is_visible()
 click('pick')
 dock.wait_for()
 assert not gate.count()
 t.evaluate('window.notifyStorage=null')
 page.close()
 print('PASS live unlock, no duplicate prompt on configured upgrade and immediate re-lock after detach')
 assert '通过校验' in t.locator('#feedback').inner_text() and not run('vault.status',True)['locked']
 snap=t.evaluate("loadIndex()")
 md=t.evaluate("read('notes/n-one.md')")
 print(md[:260])
 assert '## 一条旧笔记' in md and 'int counter = 7;' in md and '.png)' in md
 assert '.svg)' in t.evaluate("read('notes/n-two.md')")
 assert snap['settings']['margin7:off']==['speech']
 if os.getenv('QA_SCREEN'):t.screenshot(path='../vaultQA/connected.png')
 print('PASS formatted Markdown, PNG, handwriting and preferences')
 pic='assets/'+snap['assets']['pic']['hash']+'.png'
 other='records/n-two-'+str(snap['records']['two']['slot'])+'.json'
 def stamp():
  return t.evaluate('paths=>Promise.all(paths.map(async path=>(await (await file(path)).getFile()).lastModified))',[pic,other,'notes/n-two.md'])
 unchanged=stamp()
 new=run('patch',base=a,patch={'payload':payload('修改后的笔记')})['after']
 t.wait_for_timeout(2350)
 assert t.evaluate('loadIndex()')['commit']!=snap['commit'],run('vault.status',True)
 t.wait_for_timeout(200)
 assert stamp()==unchanged and run('vault.status',True)['pending']==0
 assert '修改后的笔记' in t.evaluate("read('notes/n-one.md')")
 print('PASS incremental writes leave unchanged media and documents untouched')
 with t.expect_download() as download: click('zip')
 with zipfile.ZipFile(download.value.path()) as z:
  assert z.testzip()==None and z.read('YSYX-Notes/'+pic)==base64.b64decode(photo.split(',')[1])
  assert '修改后的笔记' in z.read('YSYX-Notes/notes/n-one.md').decode()
  assert 'YSYX-Notes/index.json' in z.namelist()
  exported={k:base64.b64encode(z.read(k)).decode() for k in z.namelist()}
 print('PASS portable ZIP, exact original image bytes')
 snap=t.evaluate("loadIndex()")
 second=run('patch',base=new,patch={'payload':payload('授权恢复后')})['after']
 run('deny',value=True)
 assert t.evaluate("a=>rpc({op:'patch',base:a,patch:{summary:'no'}})",second).get('error')
 assert run('vault.status',True)['locked']
 t.wait_for_timeout(2350)
 info=run('vault.status',True)
 assert info['pending']==1 and '授权' in info['error'] and snap==t.evaluate('loadIndex()'),info
 run('deny',value=False)
 click('now')
 snap=t.evaluate('loadIndex()')
 assert run('vault.status',True)['pending']==0 and '授权恢复后' in t.evaluate("read('notes/n-one.md')")
 print('PASS permission loss and successful retry')
 run('interrupt',value=True)
 run('patch',base=second,patch={'payload':payload('中断测试')})
 t.wait_for_timeout(2400)
 info=run('vault.status',True)
 assert info['pending']==1 and info['error'] and snap==t.evaluate('loadIndex()'),info
 print('PASS interrupted final index write')
 reset()
 click('pick')
 assert run('vault.status',True)['count']==3
 state=run('state')
 assert state['margin7:r:one']==second and state['margin7:off']==['speech'] and state['margin7:display:highlight:pattern']=='wavy'
 assert run('storage.asset',id='pic')==photo and run('storage.asset',id='stroke')==stroke
 assert run('storage.history',id='one')==[new,a]
 assert '授权恢复后' in t.evaluate("read('notes/n-one.md')")
 assert t.evaluate("rpc({op:'vault.detach'})")['error']=='unsupported'
 print('PASS last successful backup restored to blank IndexedDB, settings, history, assets and sender isolation')
 # An attachment used only by history must survive a subsequent restore.
 stripped=payload('已删除图片')
 stripped['doc']['content'].pop()
 stripped['doc']['content'].append(dict(type='table',content=[
  dict(type='tableRow',content=[dict(type=kind,content=[dict(type='paragraph',content=[dict(type='text',text=name)])])])
  for kind,name in [('tableHeader','指令'),('tableCell','LW')]]))
 latest=run('patch',base=second,patch={'payload':stripped,'assetIds':[]})['after']
 added=run('create',note=note('four','space',[],payload('新建留白')),asset={'items':[{'data':photo}]})['after']
 assert added['assetIds'][0]!='pic'
 run('prefs',off=['speech','study'])
 seed=run('state')
 t.evaluate('stopVault()')
 t.close()
 t=open_options()
 t.wait_for_timeout(2900)
 snap=t.evaluate('loadIndex()')
 assert run('vault.status',True)['pending']==0 and 'four' in snap['records']
 assert 'LW' in t.evaluate("read('notes/n-one.md')")
 assert snap['settings']['margin7:off']==['speech','study']
 print('PASS worker restart retries pending table, new record, duplicate media and preferences')
 reset()
 click('pick')
 assert run('storage.history',id='one')[0]==second and run('state')['margin7:r:one']==latest
 assert run('storage.asset',id='pic')==photo and run('storage.asset',id=added['assetIds'][0])==photo
 assert run('state')['margin7:off']==['speech','study']
 print('PASS historical attachment retained after image deletion and full restore')
 # A user-triggered full verification and the settings poll must never
 # monopolize the record queue. Block the index stream until the write returns.
 run('hold')
 t.evaluate("()=>{window.verifying=rpc({op:'vault.backup'},true)}")
 for i in range(100):
  if run('waiting'): break
  t.wait_for_timeout(40)
 assert run('waiting')
 t.evaluate("()=>{window.pollStatus=rpc({op:'vault.status'},true)}")
 result=t.evaluate("""base=>Promise.race([rpc({op:'patch',base,patch:{summary:'校验期间继续打字'}}),
    new Promise(ok=>setTimeout(()=>ok(null),1400))])""",latest)
 run('release')
 assert result and result['data']['after']['summary']=='校验期间继续打字',result
 assert not t.evaluate("window.verifying").get('error')
 assert t.evaluate("window.pollStatus")['data']['pending']>0
 click('now')
 assert run('vault.status',True)['pending']==0
 assert run('state')['margin7:r:one']==result['data']['after']
 assert run('index.query',query='校验期间继续打字')==['one']
 print('PASS record write while manual backup and status poll are blocked, then catch up')
 click('detach')
 assert not run('vault.status',True)['name'] and t.evaluate('loadIndex()')['records']
 awaitCorrupt="""async path=>{const w=await (await file(path)).createWritable();await w.write('broken');await w.close()}"""
 t.evaluate(awaitCorrupt,pic)
 reset()
 click('pick')
 assert '校验失败' in t.locator('#feedback').inner_text()
 info=run('vault.status',True)
 assert not info['count'] and not info['name']
 assert not errors,errors
 print('PASS detach keeps files, corrupted attachment rejected before restore')
 # Expand the previously exported archive at a separate origin, as on another machine.
 t.evaluate('stopVault()')
 t.close()
 origin='https://second-device.test'
 t=open_options()
 assert run('vault.status',True)['count']==0
 t.evaluate("""async entries=>{
  const base=await navigator.storage.getDirectory()
  for(const [k,v] of Object.entries(entries)){
    let h=base,parts=k.split('/')
    while(parts.length>1)h=await h.getDirectoryHandle(parts.shift(),{create:true})
    const w=await (await h.getFileHandle(parts[0],{create:true})).createWritable()
    await w.write(Uint8Array.from(atob(v),ch=>ch.charCodeAt(0)))
    await w.close()
  }
  window.showDirectoryPicker=()=>base.getDirectoryHandle('YSYX-Notes')
  window.root=window.showDirectoryPicker
 }""",exported)
 click('pick')
 assert run('state')['margin7:r:one']==new and run('storage.asset',id='pic')==photo
 assert run('storage.history',id='one')==[a] and run('vault.status',True)['name']=='YSYX-Notes'
 print('PASS extracted ZIP restored to separate empty origin by selecting YSYX-Notes directly')
 click('detach')
 snap=t.evaluate('loadIndex()')
 assert t.evaluate("a=>rpc({op:'patch',base:a,patch:{summary:'no'}})",new).get('error')
 assert run('vault.status',True)['locked']
 t.evaluate("window.showDirectoryPicker=async()=>await (await navigator.storage.getDirectory()).getDirectoryHandle('separate',{create:true})")
 click('pick')
 changed=run('patch',base=new,patch={'payload':payload('另一台设备上的修改')})['after']
 click('now')
 click('detach')
 t.evaluate('window.showDirectoryPicker=window.root')
 click('pick')
 assert '不同版本' in t.locator('#feedback').inner_text()
 assert not run('vault.status',True)['name'] and run('state')['margin7:r:one']==changed
 assert t.evaluate('loadIndex()')==snap
 print('PASS same ID conflict preserves both versions without changing directory')
 assert not errors,errors
 b.close()
