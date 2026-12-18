"""Geometry and hit-testing for controls that scroll behind the global toolbar."""
import os

def run(t,q,paper,ed,put,wait,saved):
    dock=q('.dock')
    footer=paper.locator('.paper-tail')
    fold=footer.locator('.fold-here')
    head=paper.locator('.paper-toggle')
    def rect(el):
        return el.evaluate("""el=>{
            const {left,top,right,bottom,width,height}=el.getBoundingClientRect()
            return [left,top,right,bottom,width,height].map(x=>Math.round(x*10)/10)
        }""")
    def resize(w,h):
        t.set_viewport_size({'width':w,'height':h})
        wait(390)
    def frame(name):
        if os.getenv('QA_SCREEN'):
            t.screenshot(path='../dock-'+name+'.png')
    def clickable(el):
        # No locator.click: it could scroll a broken control out from under the dock.
        box=rect(el)
        point=el.evaluate("""el=>{
          const {left,top,width,height}=el.getBoundingClientRect(),x=left+width/2,y=top+height/2
          const hit=el.getRootNode().elementFromPoint(x,y)
          return [x,y,hit===el||el.contains(hit),hit?.className,hit?.innerText?.slice(0,25)]
        }""")
        assert point[2],(point,box,rect(dock))
        return point[:2]
    def visibleDock():
        return dock.locator('.more') if dock.evaluate("d=>d.classList.contains('dock-small')") else dock
    def clear(el):
        l,u,r,b,*_=rect(el)
        x,y,z,h,*_=rect(visibleDock())
        assert min(r,z)<=max(l,x) or min(b,h)<=max(u,y),('covered',rect(el),rect(dock))
    def bottom():
        assert ed.evaluate('el=>el.getRootNode().activeElement===el')
        last=ed.locator('p').last
        l,u,r,b,*_=rect(last)
        assert u>48 and b<t.viewport_size['height'],rect(last)
        clear(last)
        clear(footer)
        clickable(fold)
    t.locator('main').evaluate("el=>el.style.paddingBlock='1150px'")
    resize(820,640)
    code='\n'.join('  printf("addr = %x, data = %x", addr, data);' for _ in range(18))
    put(ed, '', '<pre><code class="language-c">'+code+'</code></pre><p>目前只是获取。</p>')
    wait(400)
    assert ed.locator('.write-code').count()
    fold.click();wait(470)
    head.click();wait(600)
    print('Open at 820x640','dock',rect(dock),'button',rect(fold),'footer',rect(footer))
    frame('end')
    bottom()
    print('PASS footer and last line are fully visible on resume')
    def place(el,y):
        t.evaluate('by=>window.scrollBy({top:by,behavior:"instant"})',rect(el)[1]-y)
        wait(235)
        assert abs(rect(el)[1]-y)<2,(rect(el),y)
    def home():
        return dock.evaluate('d=>[d.offsetLeft,d.offsetTop,d.offsetWidth,d.offsetHeight]')
    def stable():
        prev=rect(visibleDock())
        t.evaluate('window.dispatchEvent(new Event("resize"))')
        wait(190)
        box=rect(visibleDock())
        assert box==prev,(prev,box)
        assert box[0]>=3 and box[1]>=3 and box[2]<=t.viewport_size['width'] and box[3]<=t.viewport_size['height'],box
        clickable(dock.locator('.more'))
    def manualFooter():
        place(fold,home()[1]+4)
        clear(fold)
        clear(footer.locator('.write-status'))
        clear(ed.locator('p').last)
        stable()
        clear(ed)
        if t.viewport_size['width']==320:
            assert dock.evaluate("d=>d.classList.contains('dock-small')")
            t.mouse.click(*clickable(dock.locator('.more')));wait(320)
            assert q('.panel .command-list').is_visible()
            q('.panel').get_by_text('关闭',exact=True).click();wait(220)
        frame('manual-'+str(t.viewport_size['width']))
        t.mouse.click(*clickable(fold));wait(480)
        assert saved()['layout']['collapsed']
        place(head,190)
        assert abs(rect(dock)[1]-home()[1])<1
        assert dock.locator('.add-dock').is_visible()
    def openAtBottom():
        place(head,home()[1]+5)
        clear(head)
        t.mouse.click(*clickable(head));wait(560)
        assert not saved()['layout']['collapsed']
        bottom()
    copy=paper.locator('.write-code-head').get_by_text('复制',exact=True)
    place(copy,14)
    frame('top')
    t.mouse.click(*clickable(copy));wait(180)
    assert t.evaluate('window.copied')==code
    place(copy,home()[1]+6)
    clear(copy)
    clickable(copy)
    print('PASS copy control at the sticky top and bottom toolbar positions')
    manualFooter()
    for w,h in [(660,590),(390,740),(320,560),(820,390)]:
        resize(w,h)
        openAtBottom()
        frame('end-'+str(w))
        t.keyboard.press('Enter');t.keyboard.insert_text('接着写'+str(w))
        wait(600)
        bottom()
        manualFooter()
        assert saved()['payload']['text'].endswith('接着写'+str(w))
        print('PASS real center hit, fold, reopen and type',w,h,home())
    resize(620,625)
    openAtBottom()
    ed.evaluate("""async el=>{
      const cv=document.createElement('canvas');cv.width=680;cv.height=554
      cv.getContext('2d').fillRect(50,50,220,150)
      const data=new DataTransfer()
      data.items.add(new File([await new Promise(r=>cv.toBlob(r))],'shot.png',{type:'image/png'}))
      el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,composed:true,cancelable:true}))
    }""")
    wait(750)
    bottom()
    grip=ed.locator('[data-resize-handle]').last
    place(grip,home()[1]+7)
    clear(grip)
    clickable(grip)
    align=ed.locator('.write-image-tools select').last
    place(align,home()[1]+7)
    clear(align);clickable(align)
    place(grip,17)
    clickable(grip)
    print('PASS pasted image, resize handle and image controls are reachable')
    # Simulate a note immediately before the end of the article.
    paper.evaluate("""el=>{
      const slot=document.querySelector('ysyx-space')
      const style=document.createElement('style')
      style.textContent='html,body,main {height:auto!important;min-height:0!important;padding-bottom:0!important;margin-bottom:0!important}ysyx-space ~ *{display:none!important}'
      document.head.append(style)
    }""")
    wait(350)
    t.evaluate('window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"})')
    wait(350)
    frame('last')
    assert t.evaluate('Math.abs(innerHeight+scrollY-document.documentElement.scrollHeight)')<2
    clear(fold);clear(footer.locator('.write-status'));clickable(fold);stable()
    t.mouse.click(*clickable(fold));wait(480)
    assert saved()['layout']['collapsed']
    print('PASS end of document, no scroll range remaining')
