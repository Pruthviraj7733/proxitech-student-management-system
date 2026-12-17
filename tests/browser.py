from playwright.sync_api import sync_playwright
pwd=next(l.split('=')[1].strip() for l in open('.env') if l.startswith('DEMO_PASSWORD'))
import os
url=os.getenv('URL','http://127.0.0.1:'+os.getenv('HTTP_PORT','80'))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for u in ['public','admin','student','trainer','accountant','counsellor','hr','placement','operations','superadmin']:
  t=b.new_page(viewport={'width':1366,'height':875})
  t.on('pageerror',lambda e:print('ERROR',e))
  t.set_default_timeout(8000)
  t.goto(url+('/' if u=='public' else '/admin/' if u=='admin' else '/portal/'))
  if u=='public':
   t.locator('.course').first.wait_for()
   t.get_by_text('Enquire now').click()
   t.fill('[name=name]','Sample Visitor')
   t.fill('[name=email]','visitor@example.com')
   t.locator('form button').click()
   t.get_by_text('Enquiry received.',exact=False).wait_for()
  else:
   t.fill('input[name=email]',u+'@proxitech.demo')
   t.fill('input[type=password]',pwd)
   t.locator('form button').click()
   t.locator('.kpis').wait_for()
   if u=='admin':
    t.wait_for_timeout(1250)
    for button in t.locator('aside button').all():
     button.click()
     t.wait_for_timeout(60)
     t.locator('main h2').wait_for()
   if u=='student':
    t.get_by_text('Fee accounts',exact=True).first.click()
    t.get_by_text('Pay fees',exact=True).click()
    t.fill('input[type=number]','50')
    t.get_by_text('Simulate failure').click()
    t.locator('.toast').wait_for()
    t.get_by_text('Receipts',exact=True).click()
    t.get_by_text('Receipt',exact=True).first.click()
    t.locator('[role=dialog]').wait_for()
   t.set_viewport_size({'width':390,'height':844})
   t.wait_for_timeout(800)
   assert t.evaluate("document.documentElement.scrollWidth")<=390
  print('OK',u,flush=True)
  t.close()
