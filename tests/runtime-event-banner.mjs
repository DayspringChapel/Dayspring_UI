// Local fixtures only. Verifies banner behavior without changing any real event.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const now=Date.parse('2026-12-02T12:00:00Z');
const make=(id,days,extra={})=>({id,heading:id+' event',description:'Join us for worship and community.',isPublished:true,eventDate:new Date(now+days*86400000).toISOString(),...extra});
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const mode of [{width:1280,mobile:false,reduce:false},{width:390,mobile:true,reduce:false},{width:390,mobile:true,reduce:true}]){
  const context=await browser.newContext({viewport:{width:mode.width,height:950},hasTouch:mode.mobile,isMobile:mode.mobile,reducedMotion:mode.reduce?'reduce':'no-preference',timezoneId:'America/Los_Angeles'});
  await context.addInitScript(value=>{window.__eventNow=value;Date.now=()=>window.__eventNow;},now);
  let events=[make('Far',12),make('Near',2),make('Middle',6),make('Outside',15),make('Draft',1,{isPublished:false}),make('Archived',1,{isArchived:true})];
  await context.route('**/api/**',route=>{const path=new URL(route.request().url()).pathname;return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(path.endsWith('/Events')?events:path==='/api/livestream'?{youTube:{active:false}}:[])});});
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});
  const banner=page.getByRole('region',{name:'Upcoming events',exact:true});await banner.waitFor();
  const links=banner.getByRole('link');assert.deepEqual(await links.evaluateAll(items=>items.map(x=>x.getAttribute('href'))),['/content/event/Near','/content/event/Middle','/content/event/Far']);
  const track=banner.locator('[class*="track"]').first();
  if(mode.reduce)assert.equal(await track.evaluate(el=>getComputedStyle(el).animationName),'none');
  else{
   assert.notEqual(await track.evaluate(el=>getComputedStyle(el).animationName),'none');
   const pause=banner.getByRole('button',{name:'Pause event announcements',exact:true});await pause.click();await banner.getByRole('button',{name:'Resume event announcements',exact:true}).waitFor();
   const paused=await track.evaluate(el=>getComputedStyle(el).transform);await page.waitForTimeout(180);assert.equal(await track.evaluate(el=>getComputedStyle(el).transform),paused);
   await banner.getByRole('button',{name:'Resume event announcements',exact:true}).click();await page.mouse.move(5,800);assert.equal(await track.evaluate(el=>getComputedStyle(el).animationPlayState),'running');
  }
  if(mode.mobile)await page.getByRole('button',{name:'Open mobile menu'}).tap();
  const nav=page.getByRole('navigation',{name:mode.mobile?'Mobile navigation':'Primary navigation'});
  if(mode.mobile)await nav.getByRole('button',{name:'Upcoming event details'}).tap();else await nav.getByRole('link',{name:'Events',exact:true}).hover();
  await nav.getByText('Near event',{exact:true}).waitFor();assert.equal(await nav.getByText('Middle event',{exact:true}).count(),0);assert.match(await nav.locator('time').textContent(),/13:00|1:00/);assert.match(await nav.locator('time').textContent(),/WAT/);
  if(mode.mobile)await page.getByRole('button',{name:'Close mobile menu'}).tap();
  else{await links.first().focus();assert.equal(await track.evaluate(el=>getComputedStyle(el).animationName),'none');await banner.getByRole('button').focus();}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`../.tmp/event-banner-${mode.width}-${mode.reduce?'static':'moving'}.png`});
  events=[make('Today',0,{eventDate:'2026-12-02T08:00:00Z'})];
  await page.addInitScript(()=>{window.__eventNow=Date.parse('2026-12-02T22:59:59.999Z');Date.now=()=>window.__eventNow;});
  await page.reload({waitUntil:'domcontentloaded'});await banner.getByRole('link',{name:/Today event/}).first().waitFor();
  await page.evaluate(()=>{window.__eventNow=Date.parse('2026-12-02T23:00:00Z');window.dispatchEvent(new Event('focus'));});await banner.waitFor({state:'detached'});
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: two-week nearest-first ticker, published-only filtering, pause/resume, keyboard/static reduced-motion access, nearest hover/mobile preview, WAT dates from another timezone, event-day expiry and no mobile overflow.');
}finally{await browser.close();}
