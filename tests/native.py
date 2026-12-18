from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,os
d=Path('dist/YSYX-Margin').resolve()
with sync_playwright() as p:
 c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),headless=True,channel='chromium' if not os.getenv('CHROMIUM') else None,executable_path=os.getenv('CHROMIUM'),ignore_default_args=['--disable-extensions'],args=['--disable-extensions-except='+str(d),'--load-extension='+str(d)])
 try:
  page=c.new_page();page.route('https://ysyx.oscc.cc/docs/**',lambda r:r.fulfill(body='<main><h1>D5</h1><p>测试 MMIO</p></main>',content_type='text/html; charset=utf-8'))
  page.goto('https://ysyx.oscc.cc/docs/2407/d/5.html')
  page.locator('ysyx-margins').wait_for(state="attached",timeout=4300)
  assert c.service_workers or c.wait_for_event('serviceworker',timeout=4500)
  print('PASS native')
 finally:c.close()
