// Synthetic local players. No production broadcast, message or view is created.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const viewport of [{width:390,height:844},{width:1280,height:950},{width:844,height:390}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});let banner=true,iframeReads=0;
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(url.hostname==='www.youtube.com'&&url.pathname.startsWith('/embed/')){iframeReads++;return route.fulfill({status:200,contentType:'text/html',body:'<body style="margin:0;background:#172b43;color:white;display:grid;place-items:center;height:100vh;font:20px Arial">Local scroll-player fixture</body>'});}
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/livestream')return json({youTube:{active:true,url:'https://youtu.be/abcdefghijk',description:'Current live service'}});
   if(url.pathname.endsWith('/Events'))return json(banner?[{id:'event',heading:'Upcoming service',isPublished:true,eventDate:new Date(Date.now()+86400000).toISOString()}]:[]);
   if(url.pathname.endsWith('/video-library/lmnopqrstuv'))return json({videoId:'lmnopqrstuv',title:'Previous recording',folder:'Services/Sunday Sermon',date:'2026-12-01T10:00:00Z',views:100});
   if(url.pathname.startsWith('/api/live-engagement/'))return json(url.pathname.endsWith('/comments')?{comments:[{id:'comment',authorName:'Visitor',text:'Watching the service',postedAt:'2026-12-20T10:00:00Z'}],sharingState:'Connected'}:{counts:{},mine:[]});
   if(url.pathname.endsWith('/Comments'))return json([{id:'comment',authorName:'Visitor',text:'Watching the recording',postedAt:'2026-12-01T10:00:00Z',source:'Website'}]);
   if(url.pathname.startsWith('/api/live-analytics/'))return json({watching:1,views:1,playbackMeasured:true});
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const recording of [false,true]){
   banner=true;await page.goto(origin+(recording?'/live?v=lmnopqrstuv':'/live'),{waitUntil:'domcontentloaded'});
   const iframe=page.getByTitle(recording?'Previous recording':'YouTube Live Stream',{exact:true});await iframe.waitFor();await page.getByRole('region',{name:'Upcoming events',exact:true}).waitFor();
   const options=page.getByRole('group',{name:`${recording?'Previous recording':'YouTube Live Stream'} player options`,exact:true});const root=options.locator('..');
   // Ensure the player has been seen and keep sufficient page content to exercise scrolling.
   await root.scrollIntoViewIfNeeded();await page.waitForTimeout(300);await iframe.evaluate(el=>window.__scrollPlayer=el);const reads=iframeReads;
   const initial=await root.boundingBox();const title=page.getByRole('heading',{name:recording?'Previous recording':'Current live service',exact:true});const titleTop=await title.evaluate(el=>el.getBoundingClientRect().top);
   await page.evaluate(()=>{const spacer=document.createElement('div');spacer.id='scroll-content';spacer.style.height='2200px';spacer.textContent='More content under the player';document.querySelector('main').append(spacer);});
   const originalY=await root.evaluate(el=>el.getBoundingClientRect().top+scrollY);
   await page.evaluate(y=>window.scrollTo(0,y+160),originalY);
   const pinned=page.locator('[data-pinned-player="true"]');await pinned.waitFor();
   const headerBottom=await page.locator('.public-site > header').evaluate(el=>el.getBoundingClientRect().bottom);const box=await pinned.boundingBox();
   assert.ok(box.y>=headerBottom&&box.y<viewport.height);assert.ok(box.x>=0&&box.x+box.width<=viewport.width+1);assert.ok(box.height<=(viewport.height-box.y)*.55+1);assert.ok(box.height<=initial.height+1);
   assert.ok(await title.evaluate(el=>el.getBoundingClientRect().top)<titleTop,'Title/details should keep scrolling rather than pinning with the video');
   assert.equal(await page.getByRole('region',{name:'Watch and conversation'}).getByRole('complementary').evaluate(el=>getComputedStyle(el).position),'static');
   await page.evaluate(()=>window.scrollBy(0,500));await page.waitForTimeout(100);assert.ok(Math.abs((await pinned.boundingBox()).y-box.y)<1);
   assert.equal(await iframe.evaluate(el=>el===window.__scrollPlayer),true);assert.equal(iframeReads,reads,'Pinning must keep the same playing iframe');
   if(viewport.width<768){await page.getByRole('button',{name:'Open mobile menu',exact:true}).click();await pinned.waitFor({state:'detached'});await page.getByRole('button',{name:'Close mobile menu',exact:true}).click();await pinned.waitFor();}
   await page.getByRole('region',{name:'Upcoming events',exact:true}).evaluate(el=>el.style.display='none');
   await page.waitForFunction(()=>{const frame=document.querySelector('[data-pinned-player="true"]'),header=document.querySelector('.public-site > header');return frame&&Math.abs(frame.getBoundingClientRect().top-header.getBoundingClientRect().bottom-8)<1;});
   await pinned.screenshot({path:`../.tmp/scroll-player-${viewport.width}-${recording?'recording':'live'}.png`});
   await options.getByRole('button',{name:'↙ Return to video',exact:true}).click();await pinned.waitFor({state:'detached'});assert.equal(await iframe.evaluate(el=>el===window.__scrollPlayer),true);assert.equal(iframeReads,reads);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: live/recorded player remains under dynamic navigation while titles, reactions and comments scroll; usable portrait/desktop/landscape height; same iframe without reload; return to video and no horizontal overflow.');
}finally{await browser.close();}
