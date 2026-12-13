// Local fixtures only: no real event or broadcast is changed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const now=Date.parse('2026-12-02T12:00:00Z');
const make=(id,days,extra={})=>({id,heading:id+' event',description:'Join us for worship and community.',isPublished:true,eventDate:new Date(now+days*86400000).toISOString(),...extra});
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
async function finishPass(page,banner,expected){
 const old=await banner.locator('[class*="track"]').elementHandle();
 await old.evaluate(el=>{
  const animation=el.getAnimations()[0];if(!animation)throw new Error('Expected a scrolling animation');
  const view=el.parentElement.getBoundingClientRect();animation.pause();animation.currentTime=0;
  window.__entryOutside=el.getBoundingClientRect().left>=view.right;
  el.addEventListener('animationend',()=>{window.__exitOutside=el.getBoundingClientRect().right<=view.left;},{once:true});
  animation.finish();
 });
 await page.waitForFunction(el=>!el.isConnected,old);
 await banner.locator('[data-ready="true"]').waitFor();
 assert.equal(await page.evaluate(()=>window.__entryOutside),true,'Each pass must enter from outside the right edge');
 assert.equal(await page.evaluate(()=>window.__exitOutside),true,'The previous event must completely exit the left edge');
 assert.equal(await banner.getByRole('link').count(),1,'Never show two event rows or duplicated announcements');
 assert.equal(await banner.getByRole('link').getAttribute('href'),'/content/event/'+expected);
 await old.dispose();
}
try{
 for(const mode of [{width:1280,mobile:false,reduce:false},{width:390,mobile:true,reduce:false},{width:390,mobile:true,reduce:true}]){
  const context=await browser.newContext({viewport:{width:mode.width,height:950},hasTouch:mode.mobile,isMobile:mode.mobile,reducedMotion:mode.reduce?'reduce':'no-preference',timezoneId:'America/Los_Angeles'});
  await context.addInitScript(value=>{window.__eventNow=value;Date.now=()=>window.__eventNow;},now);
  let events=[make('Far',12),make('Near',2),make('Middle',6),make('Outside',15),make('Draft',1,{isPublished:false}),make('Archived',1,{isArchived:true})];
  await context.route('**/api/**',route=>{const path=new URL(route.request().url()).pathname;return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(path.endsWith('/Events')?events:path==='/api/livestream'?{youTube:{active:false}}:[])});});
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});
  const banner=page.getByRole('region',{name:'Upcoming events',exact:true});await banner.locator('[data-ready="true"]').waitFor();
  assert.equal(await banner.getByRole('link').count(),1);assert.equal(await banner.getByRole('link').getAttribute('href'),'/content/event/Near');
  const initialTop=await banner.evaluate(el=>el.getBoundingClientRect().top);
  await page.evaluate(()=>{const spacer=document.createElement('div');spacer.id='scroll-check';spacer.style.height='2000px';document.querySelector('main').append(spacer);window.scrollTo(0,600);});
  await page.waitForTimeout(200);
  assert.ok(Math.abs(await banner.evaluate(el=>el.getBoundingClientRect().top)-initialTop)<1,'Banner must remain fixed below navigation during page scrolling');
  await page.evaluate(()=>{window.scrollTo(0,0);document.getElementById('scroll-check').remove();});
  assert.equal(await banner.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(166, 30, 50)');
  assert.equal(await banner.getByRole('link').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
  const inline=await banner.getByRole('link').evaluate(el=>[...el.children].map(x=>x.getBoundingClientRect().top));assert.ok(Math.max(...inline)-Math.min(...inline)<2,'Title, description, date and time must be one row');
  const track=banner.locator('[class*="track"]').first();
  if(mode.reduce){
   assert.equal(await track.evaluate(el=>getComputedStyle(el).animationName),'none');
   assert.equal(await banner.getByRole('button',{name:'Pause event announcements'}).count(),0);
   for(const expected of ['Middle','Far','Near']){await banner.getByRole('button',{name:'Next event announcement'}).click();assert.equal(await banner.getByRole('link').getAttribute('href'),'/content/event/'+expected);}
  }else{
   assert.equal(await track.evaluate(el=>getComputedStyle(el).animationIterationCount),'1');
   await banner.getByRole('button',{name:'Pause event announcements',exact:true}).click();await banner.getByRole('button',{name:'Resume event announcements',exact:true}).waitFor();
   const paused=await track.evaluate(el=>getComputedStyle(el).transform);await page.waitForTimeout(180);assert.equal(await track.evaluate(el=>getComputedStyle(el).transform),paused);
   await banner.getByRole('button',{name:'Resume event announcements',exact:true}).click();await page.mouse.move(5,800);
   await finishPass(page,banner,'Middle');await finishPass(page,banner,'Far');await finishPass(page,banner,'Near');
  }
  if(mode.mobile)await page.getByRole('button',{name:'Open mobile menu'}).tap();
  const nav=page.getByRole('navigation',{name:mode.mobile?'Mobile navigation':'Primary navigation'});
  if(mode.mobile)await nav.getByRole('button',{name:'Upcoming event details'}).tap();else await nav.getByRole('link',{name:'Events',exact:true}).hover();
  await nav.getByText('Near event',{exact:true}).waitFor();assert.equal(await nav.getByText('Middle event',{exact:true}).count(),0);assert.match(await nav.locator('time').textContent(),/WAT/);
  if(mode.mobile)await page.getByRole('button',{name:'Close mobile menu'}).tap();
  else{await banner.getByRole('link').focus();assert.equal(await track.evaluate(el=>getComputedStyle(el).animationName),'none');await banner.getByRole('button').focus();}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  // One eligible event must replay as a fresh right-to-left pass, never as a duplicated ticker.
  events=[make('Only',2)];await page.reload({waitUntil:'domcontentloaded'});await banner.locator('[data-ready="true"]').waitFor();
  assert.equal(await banner.getByRole('link').count(),1);
  if(!mode.reduce){await finishPass(page,banner,'Only');await finishPass(page,banner,'Only');}
  events=[make('Today',0,{eventDate:'2026-12-02T08:00:00Z'})];
  await page.addInitScript(()=>{window.__eventNow=Date.parse('2026-12-02T22:59:59.999Z');Date.now=()=>window.__eventNow;});
  await page.reload({waitUntil:'domcontentloaded'});await banner.getByRole('link',{name:/Today event/}).waitFor();
  await page.evaluate(()=>{window.__eventNow=Date.parse('2026-12-02T23:00:00Z');window.dispatchEvent(new Event('focus'));});await banner.waitFor({state:'detached'});
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: red/white single-row banner; one event fully exits before the next enters; nearest-first rotation and single-event repetition; pause/resume; reduced-motion manual browsing; existing hover/mobile details; WAT expiry; no mobile overflow.');
}finally{await browser.close();}
