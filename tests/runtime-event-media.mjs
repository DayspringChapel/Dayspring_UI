// Disposable local API fixtures; no published event or external media is changed.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
const require=createRequire(import.meta.url), {chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin='http://localhost:3002';
let event={id:'fixture',heading:'Community celebration',description:'Join us for this event.',location:'Dayspring Chapel, Lagos',eventDate:new Date(Date.now()+3*86400000).toISOString(),eventImage:'/about-us1.png',highlightYoutubeUrl:'https://youtu.be/abcdefghijk',videoPurpose:'Trailer',videos:[{id:'yt',title:'Celebration trailer',purpose:'Trailer',youtubeUrl:'https://youtu.be/abcdefghijk'},{id:'upload',title:'Uploaded highlights',purpose:'Highlight',videoUrl:'/fixture.mp4'}]};
const api=createServer((req,res)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(req.url.startsWith('/api/v1/Events/fixture/event')?{data:event}:req.url.startsWith('/api/v1/Events')?{data:[event]}:[]));});
await new Promise(resolve=>api.listen(3302,'127.0.0.1',resolve));
const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p','3002'],{env:{...process.env,BACKEND_API_URL:'http://127.0.0.1:3302'},stdio:'ignore'});
let browser;
try{
 for(let attempt=0;attempt<60;attempt++){try{const response=await fetch(origin+'/manifest.webmanifest');if(response.ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,500));}
 browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
 for(const width of [1280,390,844]){
  const context=await browser.newContext({viewport:{width,height:1200},reducedMotion:'reduce',timezoneId:'America/New_York'});
  await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();if(url.pathname.startsWith('/api/'))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(url.pathname.endsWith('/Events')?[event]:[])});if(url.pathname==='/fixture.mp4')return route.fulfill({status:204});return route.continue();});
  const page=await context.newPage(), errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
  for(const path of ['/events','/content/event/fixture']){
   await page.goto(origin+path,{waitUntil:'domcontentloaded'});
   const feature=page.getByRole('region',{name:'Featured event: Community celebration'});
   await feature.getByRole('img',{name:'Community celebration flyer background',exact:true}).waitFor();
   const facts=feature.locator('dl');await facts.getByText('Dayspring Chapel, Lagos',{exact:true}).waitFor();
   assert.match(await facts.textContent(),/WAT/);
   const heroBox=await feature.locator('h1').evaluate(el=>el.parentElement.parentElement.getBoundingClientRect().toJSON());
   const factsBox=await facts.boundingBox();assert.ok(factsBox.y<heroBox.bottom,'Facts overlap the framed hero.');
   const first=await facts.locator(':scope > div').nth(0).boundingBox(),second=await facts.locator(':scope > div').nth(1).boundingBox();
   if(width>600)assert.equal(first.y,second.y);else assert.ok(second.y>first.y);
   const opener=feature.getByRole('button',{name:'View flyer',exact:true});await opener.click();
   let dialog=page.getByRole('dialog',{name:'Community celebration — event flyer',exact:true});
   await dialog.getByRole('img',{name:'Community celebration event flyer',exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
   await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   assert.equal(await opener.evaluate(el=>el===document.activeElement),true);
   assert.notEqual(await page.evaluate(()=>document.body.style.overflow),'hidden');
   await feature.getByRole('button',{name:'▶ Watch trailer',exact:true}).click();
   dialog=page.getByRole('dialog',{name:'Celebration trailer',exact:true});
   await dialog.locator('iframe[title="Celebration trailer"]').waitFor();
   await dialog.getByRole('button',{name:'Close event media',exact:true}).click();await dialog.waitFor({state:'hidden'});
   const media=page.getByRole('region',{name:'Media for Community celebration'});
   await media.getByRole('heading',{name:'Celebration trailer',exact:true}).waitFor();
   if(path.includes('/content/')){assert.equal(await media.getByRole('heading',{name:'Celebration trailer',exact:true}).count(),1);assert.equal(await media.locator('video').count(),1);}
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   if(path.includes('/content/')){await feature.evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+window.scrollY-100));await feature.screenshot({path:`../.tmp/classic-event-${width}.png`});}
  }
  assert.deepEqual(errors,[]);await context.close();console.log(`PASS ${width}px: classic flyer background, overlapping date/time/venue card, WAT time, responsive facts, flyer/video dialogs and focus restoration, retained attachments.`);
 }
 const context=await browser.newContext();await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());const page=await context.newPage();
 for(const kind of ['flyer','video','none']){
  event={...event,eventImage:kind==='flyer'?'/about-us1.png':null,highlightYoutubeUrl:kind==='video'?'https://youtu.be/abcdefghijk':null,videos:[],eventDate:'invalid',location:null};
  await page.goto(origin+'/content/event/fixture',{waitUntil:'domcontentloaded'});
  const feature=page.getByRole('region',{name:'Featured event: Community celebration'});await feature.waitFor();
  await feature.getByText('Date to be announced',{exact:true}).waitFor();await feature.getByText('Venue to be announced',{exact:true}).waitFor();
  assert.equal(await feature.getByRole('button',{name:'View flyer',exact:true}).count(),kind==='flyer'?1:0);
  assert.equal(await feature.getByRole('button',{name:/^▶ Watch /}).count(),kind==='video'?1:0);
 }
 await context.close();console.log('PASS flyer-only, video-only, no-media and missing event-details fallbacks.');
}finally{if(browser)await browser.close();app.kill();await new Promise(resolve=>api.close(resolve));}
