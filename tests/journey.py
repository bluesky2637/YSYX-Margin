"""One uninterrupted session, from the first selection to a fresh import."""
import zipfile

def run(t,q,a,db,wait,tap):
    problems=[]
    jobs=[]
    t.on('worker',lambda w:jobs.append(w.url))
    def check(ok,label):
        print('PASS' if ok else 'FAIL',label)
        if not ok: problems.append(label)
    def dock(label): q('.dock').get_by_text(label,exact=True).click()
    def outside(): a.click(position={'x':8,'y':10});wait(340)
    def focus(node): return node.evaluate('e=>e===e.getRootNode().activeElement')
    def note(kind):return next(n for n in db() if n['kind']==kind)
    def searchFor(text):
        dock('索引');wait(220)
        search.fill(text);wait(70)
    def close():
        if panel.is_visible():panel.get_by_text('关闭',exact=True).first.click();wait(130)
    kb=t.keyboard
    panel=q('.panel')
    search=panel.locator('input[type=search]')
    t.set_viewport_size({'width':1320,'height':740});wait(350)
    start=t.url
    a.locator('code').dblclick();wait(220)
    q('.markMenu').get_by_text('记释义',exact=True).click();wait(270)
    kb.insert_text('外设寄存器映射到地址空间')
    t.evaluate('''()=>{let api=mockAPI.storage.local;const save=api.set;api.set=async data=>{api.set=save;await new Promise(r=>setTimeout(r,210));return save(data)}}''')
    dock('索引');wait(570)
    check(len(db())==1 and '外设寄存器' in panel.inner_text(),'write and switch directly to index')
    check(focus(search),'search ready for typing after autosave')
    search.fill('没有这个内容')
    check('没有' in panel.inner_text() or '没找到' in panel.inner_text(),'actionable empty result')
    search.fill('外设寄存器')
    search.evaluate("""e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}))""")
    assert search.is_visible()
    search.press('Enter');wait(400)
    check(not panel.is_visible(),'Enter opens first search hit')
    close()
    dock('留白');a.click(position={'x':19,'y':8});wait(385)
    ed=q('.paper .write-body')
    assert focus(ed)
    kb.insert_text('访存跟踪');kb.press('Enter')
    kb.type('```c');kb.press('Enter')
    code='int n = 0;\n  n++;\nreturn n;'
    ed.evaluate("""(e,s)=>{let d=new DataTransfer();d.setData('text/plain',s);e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}""",code)
    wait(100)
    check(ed.locator('pre code').text_content()==code,'paste multi-line C source unchanged')
    kb.press('Control+Enter');kb.insert_text('末行也要保留')
    q('.paper-rename').click();wait(160)
    title=q('.title-input .write-line-body')
    title.fill('访存笔记');outside()
    check(note('space')['payload'].get('title')=='访存笔记','save paper title on outside click')
    check('末行也要保留' in note('space')['payload']['text'],'typing followed by immediate rename')
    q('.paper-tail .fold-here').click();wait(320)
    t.reload();wait(540)
    check(q('.paper-title').inner_text()=='访存笔记','paper title after reload')
    searchFor('末行也要保留')
    panel.locator('.name').first.click();wait(450)
    check(ed.is_visible() and not focus(ed),'read collapsed paper directly from index')
    if ed.is_visible():q('.paper-toggle').click();wait(300)
    t.mouse.dblclick(130,355);wait(340)
    kb.insert_text('仅用于笔记正文')
    q('.card:visible .write-title').last.click();wait(165)
    title.fill('访问时钟');outside()
    check(note('text')['anchor']['type']=='page' and note('text')['payload'].get('title')=='访问时钟','standalone titled note')
    t.goto(start.replace('5.html','6.html'));wait(620)
    check(t.evaluate("!!CSS.highlights.get('margin-recall-term')?.size"),'term marked in next chapter')
    searchFor('访问时钟')
    panel.get_by_text('移入回收站',exact=True).click();wait(300)
    undo=q('.toast .notice-action')
    check(undo.is_visible() and len(db())==2,'immediate undo for cross-chapter deletion')
    if undo.is_visible():
        undo.click();wait(360)
        check(panel.is_visible() and search.input_value()=='访问时钟','undo preserves search and focus area')
    else:
        panel.locator('select').first.select_option(label='回收站');wait(120)
        panel.get_by_text('恢复',exact=True).first.click();wait(350)
    assert len(db())==3
    close();searchFor('访问时钟')
    panel.locator('.name').first.click();wait(850)
    check(t.url.startswith(start) and q('.card:visible .write-body').count()==1,'cross-chapter return from index')
    outside()
    with t.expect_download() as pkg:kb.press('Alt+Shift+e')
    with zipfile.ZipFile(pkg.value.path()) as z:
        for name in ['notes.md','index.html']:
            assert all(x in z.read(name).decode() for x in ['外设寄存器','末行也要保留','仅用于笔记正文']),name
    print('PASS readable report with all three records')
    tap('模块')
    box=panel.locator('.toggle input').last
    box.scroll_into_view_if_needed();wait(120)
    before=panel.evaluate('e=>e.scrollTop')
    box.click();wait(480)
    check(before>0 and abs(before-panel.evaluate('e=>e.scrollTop'))<5,'module toggles preserve scroll position')
    box.click();wait(360)
    with t.expect_download() as backup:tap('导出备份')
    def contents():return {n['kind']:(n['payload'],n['page'],n['anchor']) for n in db()}
    original=contents()
    t.evaluate('localStorage.clear()');t.reload();wait(530)
    assert not db()
    tap('模块');panel.locator('input[type=file]').set_input_files(str(backup.value.path()));wait(680)
    close();t.reload();wait(600)
    check(len(db())==3 and original==contents(),'full restore into empty test storage after reload')
    tap('模块')
    pick=panel.locator('input[type=file]')
    pick.set_input_files(str(backup.value.path()));wait(500)
    check(contents()==original and len(db())==3 and '跳过 3 条' in q('.toast').inner_text(),'repeat import skips existing items')
    pick.set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"version":6}'})
    wait(300)
    check(len([url for url in jobs if url.startswith('blob:')])>=3,'daily ZIP, JSON backup and import create workers')
    check(contents()==original and '请选择 7.x 备份' in q('.toast').inner_text(),'invalid backup leaves records intact')
    assert not problems,problems

def edges(t,q,a,db,wait,tap,mark):
    import os
    kb=t.keyboard
    errors=[]
    def check(ok,label):
        print('PASS' if ok else 'FAIL',label)
        if not ok: errors.append(label)
    def shot(name):
        if os.getenv('QA_SCREEN'):t.screenshot(path='../audit/'+name+'.png')
    def dock(label):q('.dock').get_by_text(label,exact=True).click()
    def fit(node,label):
        check(node.evaluate("""e=>{let r=e.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1}"""),label)
    def hit(node,label):
        pt=node.evaluate("""e=>{let r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return e.contains(e.getRootNode().elementFromPoint(x,y))?[x,y]:null}""")
        check(bool(pt),label)
        if pt:t.mouse.click(*pt)
        else:node.click()
        wait(260)
    panel=q('.panel')
    t.set_viewport_size({'width':1030,'height':620});wait(340)
    dock('留白');a.click(position={'x':15,'y':8});wait(350)
    t.evaluate("window.saves=0;window.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key==='s')window.saves++})")
    kb.insert_text('试试边写边收起')
    kb.press('Control+s');wait(190)
    check(t.evaluate("window.saves")==0 and db()[0]['payload'].get('text')=='试试边写边收起' and
          q('.paper .write-body').evaluate('e=>e===e.getRootNode().activeElement'),'Ctrl+S saves immediately and keeps caret')

    toggle=q('.paper-toggle')
    rename=q('.paper-rename')
    title=q('.title-input .write-line-body')
    rename.click();wait(170)
    title.fill('改错了');kb.press('Escape');wait(220)
    check(title.is_hidden() and not db()[0]['payload'].get('title'),'Escape discards paper rename')
    rename.click();wait(170);title.fill('拖慢写入，再点收起')
    t.evaluate("""()=>{const api=mockAPI.storage.local, save=api.set;api.set=async data=>{api.set=save;await new Promise(r=>setTimeout(r,220));return save(data)}}""")
    toggle.click();wait(750)
    print('Records',[(n['summary'],n['layout'].get('collapsed'),n['conflict']) for n in db()])
    check(len(db())==1 and db()[0]['layout'].get('collapsed') and db()[0]['summary']=='拖慢写入，再点收起','simultaneous title and fold make one record')
    t.set_viewport_size({'width':320,'height':568});wait(460)
    a.scroll_into_view_if_needed()
    t.evaluate('scrollTo(0,300)');wait(450)
    mark(False);wait(250)
    fit(q('.markMenu'),'selection actions fit phone')
    shot('selection')
    hit(q('.markMenu').get_by_text('记释义',exact=True),'open selected term without hitting another control')
    fit(panel,'new definition fits phone')
    kb.insert_text('存储地址映射到外设');wait(270)
    shot('definition')
    hit(panel.get_by_text('保存释义',exact=True),'definition save reachable')
    assert any(n['kind']=='recall' for n in db())
    dock('更多');wait(260)
    fit(panel,'commands fit phone')
    shot('commands')
    toast=q('.toast')
    if toast.is_visible():
        check(toast.evaluate('e=>e.getBoundingClientRect().bottom') < panel.bounding_box()['y'],'status cannot obscure commands')
    tap('显示设置');wait(180)
    fit(panel,'common settings fit phone')
    shot('common')
    for name in ['英语词卡','跨页回看','原文标注','手绘','留白','连续书写','常用']:
        panel.locator('.display-tabs').get_by_text(name,exact=True).click();wait(125)
        fit(panel,name+' panel width')
    panel.get_by_text('功能开关与备份 ›',exact=True).click();wait(270)
    print('Scroll after settings',panel.evaluate('p=>p.scrollTop'))
    shot('backup')
    check(panel.evaluate('p=>p.scrollTop')<3,'new panel starts at top after scrolling through settings')
    check(panel.get_by_text('导出备份',exact=True).evaluate('e=>e.getBoundingClientRect().top>0 && e.getBoundingClientRect().bottom<innerHeight-76'),'backup above fold')
    panel.locator('.toggle').last.scroll_into_view_if_needed();wait(150)
    hit(panel.get_by_text('关闭',exact=True),'close available even at end of module list')
    t.set_viewport_size({'width':740,'height':320});wait(400)
    dock('索引');wait(230)
    fit(panel,'landscape index fits')
    shot('horizontal')
    field=panel.locator('input[type=search]')
    field.fill('拖慢');kb.press('Enter');wait(350)
    check(not panel.is_visible(),'landscape search confirmed')
    if panel.is_visible():panel.get_by_text('关闭',exact=True).click()
    assert not errors,errors

def two_tabs(t,q,a,db,wait,tap,tab):
    """Let edits cross a delayed storage round trip. Do not touch a real profile."""
    tap('留白')
    a.click(position={'x':18,'y':8});wait(400)
    t.keyboard.insert_text('同一段初始内容');t.keyboard.press('Control+s');wait(350)
    other=tab()
    original=db()[0]['id']
    def body(page):return q('.paper[data-id="'+original+'"] .write-body',page)
    assert '初始内容' in body(other).inner_text()
    other.evaluate("""()=>{const rt=mockAPI.runtime,send=rt.sendMessage;
        rt.sendMessage=m=>{if(m.op!=='patch')return send(m)
          rt.sendMessage=send
          return new Promise(done=>window.release=()=>send(m).then(done))}
        }""")
    body(other).fill('另一个窗口的修改')
    other.keyboard.press('Control+s')
    other.wait_for_function("typeof window.release==='function'")
    body(t).fill('第一个窗口的修改')
    t.keyboard.press('Control+s');wait(350)
    assert db()[0]['payload']['text']=='第一个窗口的修改'
    other.evaluate('release()');wait(500)
    expected={'第一个窗口的修改','另一个窗口的修改'}
    assert len(db())==2 and sum(n['conflict'] for n in db())==1
    assert {n['payload']['text'] for n in db()}==expected
    print('PASS simultaneous typing in two tabs: both versions retained')
    for z in [other,t]:
        assert set(q('.paper .write-body',z).all_inner_texts())==expected
    copy=next(n for n in db() if n['conflict'])
    editor=q('.paper[data-id="'+copy['id']+'"] .write-body',other)
    assert editor.evaluate('e=>e===e.getRootNode().activeElement')
    other.keyboard.insert_text('，继续补充');other.keyboard.press('Control+s');wait(420)
    expected={'第一个窗口的修改','另一个窗口的修改，继续补充'}
    assert {n['payload']['text'] for n in db()}==expected
    print('PASS both editors immediately show their own text and new typing goes into the copy')
    other.reload();other.wait_for_timeout(580)
    other.close()
    t.reload();wait(580)
    assert {n['payload']['text'] for n in db()}==expected
    tap('索引');q('.panel select').first.select_option(label='冲突副本');wait(180)
    assert q('.panel .name').count()==1
    assert '另一个窗口的修改' in q('.panel .name').first.inner_text()
    q('.panel .name').click();wait(320)
    assert '另一个窗口的修改，继续补充' in q('.paper .write-body').all_inner_texts()
    print('PASS conflict copy retrievable from index after reloading')
