// Disposable local API fixtures; no published event or external media is changed.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
const require=createRequire(import.meta.url), {chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin='http://localhost:3002';
let event={id:'fixture',heading:'Community celebration',description:'Join us for this event.',eventDate:new Date(Date.now()+3*86400000).toISOString(),eventImage:'/about-us1.png',highlightYoutubeUrl:'https://youtu.be/abcdefghijk',videoPurpose:'Trailer',videos:[{id:'yt',title:'Celebration trailer',purpose:'Trailer',youtubeUrl:'https://youtu.be/abcdefghijk'},{id:'upload',title:'Uploaded highlights',purpose:'Highlight',videoUrl:'/fixture.mp4'}]};
const api=createServer((req,res)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(req.url.startsWith('/api/v1/Events/fixture/event')?{data:event}:req.url.startsWith('/api/v1/Events')?{data:[event]}:[]));});
await new Promise(resolve=>api.listen(3302,'127.0.0.1',resolve));
const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p','3002'],{env:{...process.env,BACKEND_API_URL:'http://127.0.0.1:3302'},stdio:'ignore'});
let browser;
try{
 for(let attempt=0;attempt<60;attempt++){try{const response=await fetch(origin+'/manifest.webmanifest');if(response.ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,500));}
 browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});
  await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();if(url.pathname.startsWith('/api/'))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(url.pathname.endsWith('/Events')?[event]:[])});if(url.pathname==='/fixture.mp4')return route.fulfill({status:204});return route.continue();});
  const page=await context.newPage(), errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/events',{waitUntil:'domcontentloaded'});
  let media=page.getByRole('region',{name:'Media for Community celebration'});
  await media.getByRole('img',{name:'Community celebration event flyer',exact:true}).waitFor();
  await media.getByRole('button',{name:'Play Celebration trailer',exact:true}).waitFor();
  assert.equal(await media.getByRole('link',{name:'View full size ↗'}).getAttribute('href'),'/about-us1.png');
  await media.getByRole('link',{name:'View event details →'}).click();
  media=page.getByRole('region',{name:'Media for Community celebration'});
  await media.getByRole('heading',{name:'Uploaded highlights',exact:true}).waitFor();
  await media.scrollIntoViewIfNeeded();
  assert.equal(await media.locator('video').count(),1);
  assert.equal(await media.getByRole('heading',{name:'Celebration trailer',exact:true}).count(),1);
  assert.ok(await media.getByRole('img',{name:'Community celebration event flyer',exact:true}).isVisible());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await media.getByRole('button',{name:'Play Celebration trailer',exact:true}).click();
  await media.locator('iframe[title="Celebration trailer"]').waitFor();
  assert.deepEqual(errors,[]);await context.close();console.log(`PASS ${width}px: Events and detail pages show full flyer, interactive video, uploaded video, no duplicate featured video and no overflow.`);
 }
 const context=await browser.newContext();await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());const page=await context.newPage();
 for(const kind of ['flyer','video','none']){
 event={...event,eventImage:kind==='flyer'?'/about-us1.png':null,highlightYoutubeUrl:kind==='video'?'https://youtu.be/abcdefghijk':null,videos:[]};
 await page.goto(origin+'/content/event/fixture',{waitUntil:'domcontentloaded'});
 const media=page.getByRole('region',{name:'Media for Community celebration'});
 if(kind==='none')assert.equal(await media.count(),0);else {await media.waitFor();assert.equal(await media.locator('img[alt="Community celebration event flyer"]').count(),kind==='flyer'?1:0);}
 }
 await context.close();console.log('PASS flyer-only, video-only and no-media events.');
}finally{if(browser)await browser.close();app.kill();await new Promise(resolve=>api.close(resolve));}
