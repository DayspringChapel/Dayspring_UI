// Local browser fixtures only; no broadcast or media record is changed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});let live=true;
  await context.addInitScript(()=>{const media=window.matchMedia.bind(window);window.matchMedia=query=>query==='(display-mode: standalone)'?{matches:true,media:query,addEventListener(){},removeEventListener(){}}:media(query);});
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/livestream')return json({youTube:{active:live,url:'https://youtu.be/abcdefghijk'}});
   if(url.pathname.endsWith('/Sermons'))return json([{sermonId:'recording',title:'Recording from library',sermonType:2,youtubeUrl:'https://youtu.be/lmnopqrstuv',sermonDate:'2026-12-01'}]);
   if(url.pathname.endsWith('/video-library'))return json({items:[{videoId:'lmnopqrstuv',title:'Recording from library',date:'2026-12-01T10:00:00Z',folder:'Highlights/HCC',views:100}],total:1,folders:['Highlights/HCC'],months:['2026-12']});
   if(url.pathname.endsWith('/video-library/lmnopqrstuv'))return json({videoId:'lmnopqrstuv',title:'Archive recording',date:'2026-12-01T10:00:00Z',folder:'Services/Sunday Sermon',views:100});
   if(url.pathname.startsWith('/api/live-engagement/'))return json(url.pathname.endsWith('/comments')?{comments:[],sharingState:'Connected'}:{counts:{like:0,heart:0,amen:0,clap:0,joy:0},mine:[]});
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:/Watch highlight.*Recording from library/}).waitFor();
  const notice=page.getByRole('complementary',{name:'Live service available'});
  // Decorative autoplay videos must not trigger the recording notice.
  await page.evaluate(()=>{const video=document.createElement('video');video.id='fixture-video';video.autoplay=true;video.muted=true;video.width=200;video.height=100;document.querySelector('main').append(video);});
  await page.waitForTimeout(300);assert.equal(await notice.count(),0);
  await page.evaluate(()=>{document.querySelector('#fixture-video').controls=true;});await notice.waitFor();assert.equal(await notice.getByRole('link',{name:'Watch live now'}).getAttribute('href'),'/live');
  await page.evaluate(()=>document.querySelector('#fixture-video').remove());await notice.waitFor({state:'detached'});
  live=false;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.getByRole('button',{name:/Watch highlight.*Recording from library/}).click();await page.getByTitle('Recording from library',{exact:true}).waitFor();await page.waitForTimeout(300);assert.equal(await notice.count(),0);
  const popupJump=page.getByRole('dialog',{name:'Recording from library',exact:true}).getByRole('link',{name:'Watch live now →',exact:true});
  live=true;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await popupJump.waitFor();assert.equal(await page.getByTitle('Recording from library',{exact:true}).count(),1,'A live notification must not interrupt the recording on another page');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await popupJump.click();await page.waitForURL(origin+'/live');await page.getByTitle('YouTube Live Stream',{exact:true}).waitFor();assert.equal(await notice.count(),0);
  await page.goto(origin+'/live?v=lmnopqrstuv',{waitUntil:'domcontentloaded'});await page.getByTitle('Archive recording',{exact:true}).waitFor();await notice.waitFor();
  live=false;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await notice.waitFor({state:'detached'});assert.equal(await page.getByTitle('Archive recording',{exact:true}).count(),1);
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: live-jump button on library recordings, uploaded players and archive watch pages; hidden offline, on decorative videos and on the current live player; direct website navigation; recording preserved until chosen; mobile/PWA layout.');
}finally{await browser.close();}
