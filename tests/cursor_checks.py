"""Code coordinates in the actual shadow DOM, including drag and IME."""
def cursor_checks(t, q, a, db, wait, cdp):
    kb, mouse = t.keyboard, t.mouse
    t.set_viewport_size({'width':1320, 'height':740})
    wait(350)

    def open_code(ed):
        kb.type(chr(96) * 3 + 'c')
        kb.press('Enter')
        code = ed.locator('pre code').last
        code.wait_for()
        return code

    def show():
        code.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
        wait(150)

    def point(row, x=80):
        return code.evaluate("""(e,[row,x])=>{
          const r=e.getBoundingClientRect(), h=parseFloat(getComputedStyle(e).lineHeight)
          const g=e.previousElementSibling.getBoundingClientRect()
          const left=x==='number'?g.left+4:x==='end'?r.right-4:x==='pad'?r.right+4:r.left+x
          return [left,r.top+(row-.5)*h]
        }""", [row,x])

    def caret(expected):
        actual = code.evaluate("""e=>{
          const s=e.getRootNode().getSelection(),r=new Range()
          if(!s.isCollapsed || !e.contains(s.focusNode))return null
          r.selectNodeContents(e); r.setEnd(s.focusNode,s.focusOffset)
          return r.toString().length
        }""")
        assert actual == expected, (expected,actual)

    def selected():
        return code.evaluate('e=>e.getRootNode().getSelection().toString()')

    def click(row, x, expected):
        mouse.click(*point(row,x))
        caret(expected)

    def insert_at(row, text):
        before = code.text_content()
        n = sum(len(s)+1 for s in before.split('\n')[:row-1])
        click(row,80,n)
        kb.insert_text(text)
        assert code.text_content() == before[:n] + text + before[n:]

    q('.dock').get_by_text('留白',exact=True).click()
    a.click(position={'x':19,'y':8})
    wait(390)
    ed = q('.paper .write-body').first
    code = open_code(ed)
    show()
    click(1,80,0)
    lines = ['', 'extern uint32_t current_inst;', '', 'void m_record(int addr) {',
             '    log_write("pc = ");', '}', '    ', '', '', '']
    source = '\n'.join(lines)
    kb.insert_text(source)
    wait(350)
    show()
    assert code.text_content() == source

    def start(row):
        return sum(len(s)+1 for s in lines[:row-1])

    for i in [3,1,8,9,10]:
        for x in [1,80,'end','pad']:
            click(i,x,start(i))
    for i in range(1,len(lines)+1):
        click(i,'number',start(i))
    for i in [2,4,6,7]:
        for x in ['end','pad']:
            click(i,x,start(i)+len(lines[i-1]))
    click(7,1,start(7))
    mouse.dblclick(*point(2,16))
    assert selected() == 'extern', selected()
    for first,last in [(3,8),(8,3),(1,3)]:
        mouse.move(*point(first))
        mouse.down()
        mouse.move(*point(last),steps=8)
        mouse.up()
        assert selected() == source[min(start(first),start(last)):max(start(first),start(last))], selected()
    click(1,50,0)
    kb.down('Shift')
    mouse.click(*point(3))
    kb.up('Shift')
    assert selected() == source[:start(3)], selected()
    click(4,1,start(4))
    kb.press('ArrowUp')
    caret(start(3))
    insert_at(3,'// middle')
    insert_at(1,'// first')
    insert_at(10,'// last')
    click(8,60,code.text_content().index('\n\n\n')+1)
    cdp.send('Input.imeSetComposition',dict(text='ceshi',selectionStart=5,selectionEnd=5))
    cdp.send('Input.insertText',dict(text='测试'))
    assert code.text_content().split('\n')[7] == '测试'
    kb.press('Control+Enter')
    kb.insert_text('正文')
    kb.press('Enter')
    code = open_code(ed)
    kb.insert_text('/* 中文 */'+'x'*230+'\n\nint y;')
    show()
    assert code.evaluate('e=>{e.parentElement.scrollLeft=280;return e.parentElement.scrollLeft}')>0
    click(2,400,len(code.text_content().split('\n')[0])+1)
    kb.insert_text('// scrolled')
    assert code.text_content().split('\n')[1]=='// scrolled'
    wait(750)
    assert '// scrolled' in str(db()) and '// middle' in str(db())
    q('.paper-tail .fold-here').click()
    wait(460)
    t.locator('main p code').first.dblclick()
    wait(260)
    q('.markMenu').get_by_text('记释义',exact=True).click()
    wait(300)
    code = open_code(q('.panel .write-body').last)
    kb.insert_text('\nint j;')
    wait(350)
    insert_at(1,'// definition')
    a.click(position={'x':8,'y':10})
    wait(560)
    t.mouse.dblclick(1280,355)
    wait(400)
    code = open_code(q('.card:visible .write-body').last)
    kb.insert_text('int i;\n\nreturn i;')
    wait(350)
    insert_at(2,'// note')
    q('.card:visible .margin-write-fold').last.click()
    wait(550)
    assert '// note' in str(db()) and '// definition' in str(db())
    print('PASS code positions, gutter, selection, IME, scroll, paper, note, definition and save')
