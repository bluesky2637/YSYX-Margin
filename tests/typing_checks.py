"""Native Chromium composition and a delayed persistence callback."""
def typing_checks(t, q, a, db, wait, cdp):
    kb = t.keyboard
    def dock(label):
        q('.dock').get_by_text(label, exact=True).click()
    def ime(node, text):
        assert node.evaluate('e=>e===e.getRootNode().activeElement')
        for ch in text:
            cdp.send('Input.imeSetComposition', dict(text='zhong', selectionStart=5, selectionEnd=5))
            cdp.send('Input.insertText', dict(text=ch))
        assert text in node.text_content()
        wait(100)
    def outside():
        a.click(position={'x':8, 'y':10})
        wait(480)
    t.set_viewport_size({'width':1320,'height':740})
    wait(350)
    t.evaluate("""()=>{
      window.leaks=[]
      for(const type of ['input','beforeinput','compositionstart','compositionend'])
        document.addEventListener(type,e=>{if(e.target.localName==='ysyx-margins')leaks.push(type)})
    }""")
    a.locator('code').dblclick()
    wait(220)
    q('.markMenu').get_by_text('记释义',exact=True).click()
    wait(270)
    ime(q('.panel .write-body').last, '中文释义')
    outside()
    assert '中文释义' in str(db())
    dock('留白')
    a.click(position={'x':19,'y':8})
    wait(390)
    ed=q('.paper .write-body').first
    t.evaluate("""()=>{
      const api=mockAPI.storage.local,save=api.set
      api.set=async data=>{
        if(!Object.keys(data).some(k=>k.startsWith('margin7:r:')))return save(data)
        api.set=save
        await new Promise(ok=>window.releaseSave=ok)
        return save(data)
      }
    }""")
    ime(ed, '正在保存')
    t.wait_for_function("!!window.releaseSave",timeout=3000)
    ime(ed, '接着写完')
    assert '正在保存接着写完' in ed.text_content()
    t.evaluate("releaseSave()")
    wait(700)
    assert '正在保存接着写完' in str(db())
    kb.press('Enter')
    kb.type(chr(96)*3+'c')
    kb.press('Enter')
    kb.insert_text('int x = 0;\n'*380)
    kb.insert_text('return 42;')
    assert 'return 42;' in ed.locator('pre code').text_content()
    wait(650)
    assert '42' in ed.locator('.hljs-number').all_text_contents()
    kb.press('Control+Enter')
    ime(ed, '代码下方')
    q('.paper-rename').click()
    wait(200)
    ime(q('.title-input .write-line-body'), '标题')
    outside()
    assert '标题' in str(db()) and '代码下方' in str(db())
    q('.paper-tail .fold-here').click()
    wait(380)
    t.mouse.dblclick(130,355)
    wait(390)
    ime(q('.card:visible .write-body').last, '独立笔记')
    outside()
    assert '独立笔记' in str(db())
    assert not t.evaluate('leaks'), t.evaluate('leaks')
    print('PASS native IME, delayed save, code color refresh, definition, paper, title and note')
