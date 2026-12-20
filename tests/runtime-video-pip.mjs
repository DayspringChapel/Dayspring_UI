// Local fixtures only. Native PiP is simulated to exercise browser capability paths.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const viewport of [{width:1280,height:950},{width:390,height:844},{width:844,height:390}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});const native=viewport.width!==844;let iframeReads=0;
  await context.addInitScript(native=>{
   const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};
   Object.defineProperty(document,'pictureInPictureEnabled',{configurable:true,get:()=>native});
   Object.defineProperty(document,'pictureInPictureElement',{configurable:true,get:()=>window.__pipVideo||null});
   Object.defineProperty(HTMLMediaElement.prototype,'readyState',{configurable:true,get:()=>window.__mediaReady?1:0});
   HTMLVideoElement.prototype.requestPictureInPicture=async function(){if(window.__denyPip)throw new Error('Fixture denied');window.__pipVideo=this;window.__nativeRequests=(window.__nativeRequests||0)+1;this.dispatchEvent(new Event('enterpictureinpicture'));};
   document.exitPictureInPicture=async()=>{const video=window.__pipVideo;window.__pipVideo=null;video?.dispatchEvent(new Event('leavepictureinpicture'));};
   const media=window.matchMedia.bind(window);window.matchMedia=query=>query==='(display-mode: standalone)'?{matches:true,media:query,addEventListener(){},removeEventListener(){}}:media(query);
  },native);
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(['www.youtube.com','www.youtube-nocookie.com'].includes(url.hostname)&&url.pathname.startsWith('/embed/')){iframeReads++;return route.fulfill({status:200,contentType:'text/html',body:'<body style="margin:0;background:#172b43;color:white;display:grid;place-items:center;height:100vh;font:20px Arial">Local player fixture</body>'});}
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/auth/session')return json({id:'staff',userName:'Media',role:'superAdmin',legacyChurch:true,permissions:['CanViewMediaData','CanUploadContent','CanReviewContent','CanSubmitContent']});
   if(url.pathname==='/api/auth/session/activity')return route.fulfill({status:204});
   if(url.pathname==='/api/livestream')return json({youTube:{active:true,url:'https://youtu.be/abcdefghijk',description:'Sunday live service'}});
   if(url.pathname.endsWith('/MediaContent/native'))return json({id:'native',title:'Uploaded preview',contentTypeName:'Video',cloudinaryUrl:origin+'/fixture-video.mp4',workflowStatus:0});
   if(url.pathname.endsWith('/MediaContent/embedded'))return json({id:'embedded',title:'Embedded preview',contentTypeName:'Video',youtubeUrl:'https://youtu.be/lmnopqrstuv',workflowStatus:0});
   if(url.pathname.endsWith('/Sermons'))return json([{id:'recorded',title:'Recording',sermonType:2,youtubeUrl:'https://youtu.be/lmnopqrstuv',sermonDate:'2026-12-01T10:00:00Z'}]);
   if(url.pathname.endsWith('/video-library'))return json({items:[{videoId:'lmnopqrstuv',title:'Recording',folder:'Services/Sunday Sermon',date:'2026-12-01T10:00:00Z',views:1}],total:1,folders:['Services/Sunday Sermon'],months:['2026-12']});
   if(url.pathname.endsWith('/video-library/lmnopqrstuv'))return json({videoId:'lmnopqrstuv',title:'Recording',folder:'Services/Sunday Sermon',date:'2026-12-01T10:00:00Z',views:1});
   if(url.pathname.startsWith('/api/live-engagement/'))return json(url.pathname.endsWith('/comments')?{comments:[],sharingState:'Connected'}:{counts:{},mine:[]});
   if(url.pathname.startsWith('/api/live-analytics/'))return json({watching:1,views:1,playbackMeasured:true});
   if(url.pathname==='/fixture-video.mp4')return route.fulfill({status:200,contentType:'video/mp4',body:''});
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  async function floatingCheck(frame){
   await page.waitForTimeout(300);
   await frame.evaluate(el=>window.__originalFrame=el);const count=iframeReads;
   const button=page.getByRole('button',{name:'▣ Mini player',exact:true});await button.click();
   const floating=page.locator('[data-mini-player="true"]');await floating.waitFor();
   await page.evaluate(()=>{const spacer=document.createElement('div');spacer.id='scroll-fixture';spacer.style.height='2000px';document.querySelector('main').append(spacer);window.scrollTo(0,800);});
   const box=await floating.boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,JSON.stringify({viewport,box,url:page.url(),css:await floating.evaluate(el=>({position:getComputedStyle(el).position,width:getComputedStyle(el).width,height:getComputedStyle(el).height}))}));
   assert.equal(await frame.evaluate(el=>el===window.__originalFrame),true);assert.equal(iframeReads,count,'Floating must not reload the embedded player');
   await page.getByRole('button',{name:'↙ Return to video',exact:true}).click();await floating.waitFor({state:'detached'});
   assert.equal(await frame.evaluate(el=>el===window.__originalFrame),true);assert.equal(iframeReads,count);
   await button.click();await page.keyboard.press('Escape');await floating.waitFor({state:'detached'});await page.evaluate(()=>document.getElementById('scroll-fixture').remove());
  }
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});await page.getByTitle('YouTube Live Stream',{exact:true}).waitFor();await floatingCheck(page.getByTitle('YouTube Live Stream',{exact:true}));
  await page.goto(origin+'/library',{waitUntil:'domcontentloaded'});await page.getByRole('link',{name:/Recording.*Sermons/}).click();await page.getByTitle('Recording',{exact:true}).waitFor();await floatingCheck(page.getByTitle('Recording',{exact:true}));
  await page.goto(origin+'/admin/media/detail?id=embedded',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Play Embedded preview',exact:true}).click();await page.getByTitle('Embedded preview',{exact:true}).waitFor();await floatingCheck(page.getByTitle('Embedded preview',{exact:true}));
  await page.goto(origin+'/admin/media/detail?id=native',{waitUntil:'domcontentloaded'});await page.getByRole('group',{name:'Uploaded preview player options'}).waitFor();await page.getByRole('button',{name:'▣ Mini player',exact:true}).waitFor();
  if(native){
   const pip=page.getByRole('button',{name:'Picture-in-picture',exact:true});assert.equal(await pip.isDisabled(),true);
   await page.locator('video').evaluate(el=>{window.__mediaReady=true;el.dispatchEvent(new Event('loadedmetadata'));});await pip.click();await page.getByRole('button',{name:'Exit picture-in-picture',exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.__nativeRequests),1);
   await page.getByRole('button',{name:'Exit picture-in-picture',exact:true}).click();await pip.waitFor();await page.evaluate(()=>window.__denyPip=true);await pip.click();await page.getByRole('status').filter({hasText:'Picture-in-picture could not open'}).waitFor();
  }else assert.equal(await page.getByRole('button',{name:'Picture-in-picture',exact:true}).count(),0);
  await page.getByRole('button',{name:'▣ Mini player',exact:true}).click();await page.locator('[data-mini-player="true"]').waitFor();await page.getByRole('button',{name:'↙ Return to video',exact:true}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: live, library, embedded previews and uploaded videos; floating without iframe reload; scroll/return/Escape; native PiP entry/exit/denial; unsupported fallback; mobile/PWA/landscape without overflow.');
}finally{await browser.close();}
