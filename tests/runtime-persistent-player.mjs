// Local synthetic players only; no production streams or analytics are changed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});let reads=0;
  await context.route('**/*',route=>{
   const request=route.request(),url=new URL(request.url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(['www.youtube.com','www.youtube-nocookie.com'].includes(url.hostname)&&url.pathname.startsWith('/embed/')){reads++;return route.fulfill({status:200,contentType:'text/html',body:'<body style="background:#172b43;color:white">Local persistent player</body>'});}
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/livestream')return json({youTube:{active:true,url:'https://youtu.be/abcdefghijk',description:'Live service'}});
   if(url.pathname.endsWith('/video-library/lmnopqrstuv'))return json({videoId:'lmnopqrstuv',title:'Previous recording',folder:'Services/Sunday Sermon',date:'2026-12-01T10:00:00Z'});
   if(url.pathname.startsWith('/api/live-engagement/'))return json(url.pathname.endsWith('/comments')?{comments:[],sharingState:'Connected'}:{counts:{},mine:[]});
   if(url.pathname.startsWith('/api/live-analytics/'))return json({watching:1,views:1,playbackMeasured:true});
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage(),errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
  for(const recording of [false,true]){
   await page.goto(origin+(recording?'/live?v=lmnopqrstuv':'/live'),{waitUntil:'domcontentloaded'});
   const title=recording?'Previous recording':'YouTube Live Stream';
   let frame=page.getByTitle(title,{exact:true});await frame.waitFor();await frame.evaluate(el=>window.__retainedFrame=el);const before=reads;
   const options=page.getByRole('group',{name:`${title} player options`,exact:true});
   await options.getByRole('button',{name:'▣ Mini player',exact:true}).click();await page.locator('[data-mini-player="true"]').waitFor();
   if(width<768)await page.getByRole('button',{name:'Open mobile menu',exact:true}).click();
   const nav=page.getByRole('navigation',{name:width<768?'Mobile navigation':'Primary navigation',exact:true});
   await nav.getByRole('link',{name:'Gallery',exact:true}).click();await page.waitForURL('**/gallery');
   await page.locator('[data-mini-player="true"]').waitFor();frame=page.getByTitle(title,{exact:true});
   assert.equal(await frame.evaluate(el=>el===window.__retainedFrame),true);assert.equal(reads,before,'Navigation must not restart the embedded player');
   await page.goBack();await page.waitForURL(recording?'**/live?v=lmnopqrstuv':'**/live');await page.locator('[data-mini-player="true"]').waitFor();
   assert.equal(await frame.evaluate(el=>el===window.__retainedFrame),true);assert.equal(reads,before);
   await page.goForward();await page.waitForURL('**/gallery');await page.locator('[data-mini-player="true"]').waitFor();assert.equal(reads,before);
   await page.getByRole('button',{name:'↙ Return to video',exact:true}).click();await page.waitForURL(recording?'**/live?v=lmnopqrstuv':'**/live');
   await page.locator('[data-mini-player="true"]').waitFor({state:'detached'});assert.equal(await frame.evaluate(el=>el===window.__retainedFrame),true);assert.equal(reads,before);
   await page.getByRole('group',{name:`${title} player options`,exact:true}).getByRole('button',{name:'▣ Mini player',exact:true}).click();
   await page.locator('[data-mini-player="true"]').waitFor();
   await page.getByRole('button',{name:'Close mini player',exact:true}).click();await page.locator('[data-mini-player="true"]').waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  assert.deepEqual(errors,[]);await context.close();console.log(`PASS ${width}px: live and recorded mini players survive links, Back and Forward with the identical iframe and no reload; return-to-video and close work.`);
 }
}finally{await browser.close();}
