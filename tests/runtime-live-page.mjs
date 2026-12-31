// Synthetic local acceptance: no broadcast, channel or production data is changed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local website only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
const archive={videoId:'lmnopqrstuv',title:'Sunday service recording',description:'A message of hope.',date:'2026-11-29T09:00:00Z',duration:3600,views:1250,folder:'Services/Sunday Sermon',thumbnail:'/library.jpg'};
const short={...archive,videoId:'wxyz0123456',title:'A moment of encouragement',duration:42,folder:'Shorts'};
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce',colorScheme:'dark'});let live=false,fail=false,restricted=false,serviceTitle='Sunday service — A message of hope',liveId='abcdefghijk',automatic=true,livePageTitle='';const readVideos=[],heartbeats=[],catalogReads=[];
  await context.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};Object.defineProperty(navigator,'share',{configurable:true,value:undefined});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__copied=value;}}});});
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(url.hostname==='www.youtube.com'&&url.pathname.startsWith('/embed/'))return route.fulfill({status:200,contentType:'text/html',body:'<body style="margin:0;background:#172b43;color:white;display:grid;place-items:center;height:100vh;font:22px Arial">Local test service player</body>'});
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/auth/session')return json({id:'staff',userName:'Staff',role:'superAdmin',legacyChurch:true,permissions:['CanUploadContent','CanViewMediaData','CanReviewContent','CanSubmitContent']});
   if(url.pathname==='/api/livestream')return fail?route.fulfill({status:503}):json({livePageTitle,youTubeAutoDetect:automatic,youTube:{active:live,embedAllowed:!restricted,url:`https://youtu.be/${liveId}`,description:serviceTitle}});
   if(url.pathname.endsWith('/video-library/lmnopqrstuv'))return json(archive);
   if(url.pathname.endsWith('/video-library')){catalogReads.push(url.search);const folder=url.searchParams.get('folder');const items=[archive,short].filter(x=>!folder||x.folder===folder||x.folder.startsWith(folder+'/'));return json({items,total:items.length,folders:[archive.folder,'Services/Wednesday Services','Shorts'],months:['2026-11']});}
   if(url.pathname.startsWith('/api/live-analytics/')){if(url.pathname.endsWith('/heartbeat'))heartbeats.push(route.request().postDataJSON());return json({watching:12,views:40,playbackMeasured:true});}
   if(url.pathname.startsWith('/api/live-engagement/'))return json(url.pathname.endsWith('/comments')?{comments:[{id:'live',authorName:'Grace',text:'Joining the live service',postedAt:'2026-12-02T10:00:00Z'}],sharingState:'Connected'}:{counts:{like:2,heart:1,amen:4,clap:0,joy:0},mine:[]});
   if(url.pathname.endsWith('/Comments')){readVideos.push(url.searchParams.get('videoId'));return json([{id:'web',authorName:'Friend',text:'Website message for this recording',postedAt:'2026-11-29T10:00:00Z',source:'Website'},{id:'yt',authorName:'Viewer',text:'YouTube message for this recording',postedAt:'2026-11-29T09:50:00Z',source:'YouTube'}]);}
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${origin}/live`,{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:'We’re not broadcasting right now'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Share livestream',exact:true}).isDisabled(),true);
  await page.getByRole('link',{name:'Browse video library →',exact:true}).click();await page.waitForURL('**/library#videos');await page.getByRole('link',{name:/Sunday service recording/}).click();await page.getByTitle(archive.title,{exact:true}).waitFor();
  await page.getByText('Website message for this recording',{exact:true}).waitFor();await page.getByText('YouTube message for this recording',{exact:true}).waitFor();assert.ok(readVideos.includes(archive.videoId));
  await page.getByRole('button',{name:'Share video',exact:true}).click();await page.getByText('Website link shared or copied.',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.__copied),'https://www.dayspring-vlbc.org/live?v=lmnopqrstuv');assert.equal(heartbeats.length,0,'Recorded playback must not count as a live viewer');
  await page.reload({waitUntil:'domcontentloaded'});await page.getByTitle(archive.title,{exact:true}).waitFor();
  live=true;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByTitle('YouTube Live Stream',{exact:true}).waitFor();assert.equal(new URL(page.url()).searchParams.has('v'),false);
  await page.goto(`${origin}/live?v=${archive.videoId}`,{waitUntil:'domcontentloaded'});await page.getByTitle(archive.title,{exact:true}).waitFor();await page.getByRole('button',{name:'● Back to live',exact:true}).click();await page.getByTitle('YouTube Live Stream',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Share livestream',exact:true}).click();await page.getByText('Website link shared or copied.',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.__copied),'https://www.dayspring-vlbc.org/live');
  await page.getByRole('heading',{name:serviceTitle,exact:true}).waitFor();
  livePageTitle='Dayspring Sunday celebration';await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByRole('heading',{name:livePageTitle,exact:true}).waitFor();
  await page.goto(`${origin}/live?v=${archive.videoId}`,{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:archive.title,exact:true}).waitFor();
  await page.getByRole('button',{name:'● Back to live',exact:true}).click();await page.getByRole('heading',{name:livePageTitle,exact:true}).waitFor();
  livePageTitle='';await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByRole('heading',{name:serviceTitle,exact:true}).waitFor();
  serviceTitle='Sunday service — Updated YouTube title';await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByRole('heading',{name:serviceTitle,exact:true}).waitFor();
  serviceTitle='Wednesday service — Prayer and praise';liveId='zyxwvutsrqp';await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByRole('heading',{name:serviceTitle,exact:true}).waitFor();assert.match(await page.getByTitle('YouTube Live Stream',{exact:true}).getAttribute('src'),/zyxwvutsrqp/);
  automatic=false;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByRole('heading',{name:'Live service | Dayspring Chapel',exact:true}).waitFor();
  automatic=true;serviceTitle='';await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.waitForTimeout(300);assert.equal(await page.getByRole('heading',{name:'Live service | Dayspring Chapel',exact:true}).count(),1);
  await page.getByRole('link',{name:'Browse video library →',exact:true}).click();await page.getByRole('button',{name:'Shorts',exact:true}).click();try{await page.getByRole('link',{name:/A moment of encouragement/}).waitFor({timeout:20000});}catch(error){console.log({width,catalogReads,errors,archive:await page.getByRole('region',{name:'Video library'}).innerText()});throw error;}
  await page.getByRole('button',{name:'Sermons',exact:true}).click();await page.getByLabel('Video category').selectOption('Services/Sunday Sermon');await page.getByLabel('Recording month').selectOption('2026-11');
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});await page.getByTitle('YouTube Live Stream',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const columns=await page.getByRole('region',{name:'Watch and conversation'}).evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);assert.equal(columns,width<800?1:2);
  await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(400);await page.screenshot({path:`../.tmp/watch-redesign-${width}.png`,fullPage:true});
  fail=true;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByRole('alert').filter({hasText:'We could not refresh'}).waitFor();assert.equal(await page.getByTitle('YouTube Live Stream',{exact:true}).count(),1);
  fail=false;restricted=true;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByRole('link',{name:'Open original video ↗'}).waitFor();
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: responsive light watch layout, categorized/monthly archive, deep links, website sharing, both comment sources, automatic live priority, Back to live, no archived live-analytics pollution, and restricted-player fallback.');
}finally{await browser.close();}
