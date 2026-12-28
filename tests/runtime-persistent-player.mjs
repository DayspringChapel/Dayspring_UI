// Local synthetic players only; no production streams or analytics are changed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:950},hasTouch:width<768,isMobile:width<768,reducedMotion:'reduce'});let reads=0;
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
   const mini=page.locator('[data-mini-player="true"]'),handle=mini.getByRole('button',{name:'Move mini player',exact:true});
   const initial=await mini.boundingBox(),grip=await handle.boundingBox(),scroll=await page.evaluate(()=>scrollY);
   const target={x:width<768?initial.x:150,y:240};
   const start={x:grip.x+grip.width/2,y:grip.y+grip.height/2};
   const end={x:start.x+target.x-initial.x,y:start.y+target.y-initial.y};
   if(width<768){
    const client=await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});
    for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:start.x+(end.x-start.x)*i/8,y:start.y+(end.y-start.y)*i/8}]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await client.detach();
   }else{await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:8});await page.mouse.up();}
   await page.waitForFunction(({x,y})=>{const box=document.querySelector('[data-mini-player="true"]')?.getBoundingClientRect();return box&&Math.abs(box.x-x)<2&&Math.abs(box.y-y)<2;},target);
   assert.equal(await page.evaluate(()=>scrollY),scroll,'Touch dragging must not scroll the page');
   assert.equal(await mini.getAttribute('data-mini-dragging'),null);
   await handle.focus();await page.keyboard.press('ArrowUp');
   await page.waitForFunction(()=>Math.abs(document.querySelector('[data-mini-player="true"]').getBoundingClientRect().y-224)<2);
   await page.setViewportSize({width:844,height:390});
   await page.waitForFunction(()=>{const box=document.querySelector('[data-mini-player="true"]').getBoundingClientRect();return box.left>=11&&box.top>=11&&box.right<=innerWidth-11&&box.bottom<=innerHeight-11;});
   await page.setViewportSize({width,height:950});await handle.focus();await page.keyboard.press('Home');
   await page.waitForFunction(()=>document.querySelector('[data-mini-player="true"]').getAttribute('data-mini-positioned')===null);
   await page.keyboard.press('ArrowUp');
   const moved=await mini.boundingBox();
   assert.equal(await frame.evaluate(el=>el===window.__retainedFrame),true);assert.equal(reads,before,'Moving must not reload the video');
   if(width<768)await page.getByRole('button',{name:'Open mobile menu',exact:true}).click();
   const nav=page.getByRole('navigation',{name:width<768?'Mobile navigation':'Primary navigation',exact:true});
   await nav.getByRole('link',{name:'Gallery',exact:true}).click();await page.waitForURL('**/gallery');
   await page.locator('[data-mini-player="true"]').waitFor();frame=page.getByTitle(title,{exact:true});
   assert.equal(await frame.evaluate(el=>el===window.__retainedFrame),true);assert.equal(reads,before,'Navigation must not restart the embedded player');
   const afterNavigation=await mini.boundingBox();assert.ok(Math.abs(afterNavigation.x-moved.x)<2&&Math.abs(afterNavigation.y-moved.y)<2,'Mini-player position survives navigation');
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
  assert.deepEqual(errors,[]);await context.close();console.log(`PASS ${width}px: mouse/touch drag, keyboard move/reset, resize bounds and remembered position; live and recorded mini players survive links, Back and Forward with the identical iframe and no reload; return-to-video and close work.`);
 }
}finally{await browser.close();}
