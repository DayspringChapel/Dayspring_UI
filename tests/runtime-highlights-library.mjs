// Local fixtures only. No YouTube import, account, approval or production record is changed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
const sermon={videoId:'abcdefghijk',title:'Sunday sermon',description:'Growing in faith',folder:'Services/Sunday Sermon',date:'2026-12-01T10:00:00Z',duration:3600,views:100,thumbnail:'/about-us1.png'};
const hcc={...sermon,videoId:'lmnopqrstuv',title:'HCC highlights',folder:'Highlights/HCC',date:'2026-12-18T10:00:00Z',duration:120};
const weekly={...sermon,videoId:'wxyz0123456',title:'Weekly highlights',folder:'Highlights/Weekly highlights',date:'2026-12-19T10:00:00Z',duration:90};
try{
 for(const viewport of [{width:390,height:844},{width:1280,height:950},{width:844,height:390}]){
  const {width}=viewport;
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});let videos=[sermon],imports=[],books=0,reads=0,live=false;
  await context.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};});
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(['www.youtube.com','www.youtube-nocookie.com'].includes(url.hostname)&&url.pathname.startsWith('/embed/'))return route.fulfill({status:200,contentType:'text/html',body:'<body style="margin:0;background:#172b43;color:white;display:grid;place-items:center;height:100vh;font:20px Arial">Local video player</body>'});
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/auth/session')return json({id:'media',userName:'Media',role:'churchMedia',legacyChurch:true,permissions:['CanViewMediaData','CanUploadContent','CanReviewContent','CanSubmitContent']});
   if(url.pathname==='/api/auth/session/activity')return route.fulfill({status:204});
   if(url.pathname.endsWith('/Books')){books++;return json([]);}
   if(url.pathname.endsWith('/video-library/manage/import')){const value=route.request().postDataJSON();imports.push(value);const item=value.url.includes(hcc.videoId)?hcc:weekly;videos=videos.filter(x=>x.videoId!==item.videoId).concat({...item,folder:value.folder});return json({message:'YouTube video added to the website library.'});}
   if(url.pathname.endsWith('/video-library/manage/list'))return json({items:videos.map(x=>({...x,available:true,publishedAt:x.date,hidden:!!x.hidden})),total:videos.length,folders:videos.map(x=>x.folder),sync:{status:'Ready'}});
   if(url.pathname.includes('/video-library/manage/')&&route.request().method()==='PUT'){const id=url.pathname.split('/').at(-1),body=route.request().postDataJSON();videos=videos.map(x=>x.videoId===id?{...x,folder:body.folder,hidden:body.hidden,sortOrder:body.sortOrder,serviceDate:body.serviceDate,displayTitle:body.title}:x);return json({message:'Website organization saved.'});}
   if(url.pathname.endsWith('/video-library')){reads++;const params=url.searchParams;const items=videos.filter(x=>!x.hidden&&(!params.get('folder')||x.folder===params.get('folder')||x.folder.startsWith(params.get('folder')+'/'))&&(!params.get('month')||x.date.startsWith(params.get('month')))&&(!params.get('search')||x.title.toLowerCase().includes(params.get('search').toLowerCase())));return json({items:items.slice(0,Number(params.get('pageSize')||12)),total:items.length,folders:videos.map(x=>x.folder),months:['2026-12','2026-11']});}
   if(url.pathname.includes('/video-library/'))return json(videos.find(x=>x.videoId===url.pathname.split('/').at(-1))||sermon);
   if(url.pathname==='/api/livestream')return json({youTube:{active:live,url:'https://youtu.be/zyxwvutsrqp',description:'Current live service'}});
   if(url.pathname.startsWith('/api/live-engagement/'))return json(url.pathname.endsWith('/comments')?{comments:[],sharingState:'Connected'}:{counts:{},mine:[]});
   if(url.pathname.startsWith('/api/live-analytics/'))return json({watching:1,views:1,playbackMeasured:true});
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const waitCards=number=>page.waitForFunction(number=>document.querySelector('[aria-label="Video library"]')?.querySelectorAll('a').length===number,number);
  await page.goto(origin+'/admin/media/youtube',{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:'Add a YouTube video',exact:true}).waitFor();
  for(const video of [hcc,weekly]){
   await page.getByLabel('YouTube video URL',{exact:true}).fill(`https://youtu.be/${video.videoId}`);await page.getByLabel('Library category',{exact:true}).selectOption(video.folder);await page.getByRole('button',{name:'Add video',exact:true}).click();await page.waitForFunction(()=>document.querySelector('input[type="url"]')?.value==='');
  }
  assert.deepEqual(imports.map(x=>x.folder),['Highlights/HCC','Highlights/Weekly highlights']);
  await page.goto(origin,{waitUntil:'domcontentloaded'});const highlights=page.getByRole('region',{name:'Latest highlights'});await highlights.getByRole('heading',{name:'HCC highlights',exact:true}).waitFor();await highlights.getByRole('heading',{name:'Weekly highlights',exact:true}).waitFor();assert.equal(await highlights.getByRole('heading',{name:'Sunday sermon',exact:true}).count(),0);
  const watch=highlights.getByRole('button',{name:/Watch highlight.*HCC highlights/});const card=watch.locator('xpath=ancestor::article');const initialHeight=await card.evaluate(el=>el.getBoundingClientRect().height);
  await watch.click();const popup=page.getByRole('dialog',{name:'HCC highlights',exact:true});await popup.waitFor();await popup.getByTitle('HCC highlights',{exact:true}).waitFor();
  assert.match(await popup.getByTitle('HCC highlights',{exact:true}).getAttribute('src'),/autoplay=1/);assert.equal(await card.locator('iframe').count(),0);assert.ok(Math.abs(await card.evaluate(el=>el.getBoundingClientRect().height)-initialHeight)<1,'Opening the popup must not expand the card');assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
  const popupBox=await popup.boundingBox();assert.ok(popupBox.x>=0&&popupBox.y>=0&&popupBox.width<=viewport.width&&popupBox.height<=viewport.height);
  await popup.screenshot({path:`../.tmp/highlight-popup-${width}.png`});
  await popup.getByRole('button',{name:'▣ Mini player',exact:true}).click();await page.locator('[data-mini-player="true"]').waitFor();await popup.getByRole('button',{name:'Close highlight player',exact:true}).click();await popup.waitFor({state:'hidden'});assert.equal(await highlights.locator('iframe').count(),0);assert.equal(await page.locator('[data-mini-player="true"]').count(),0);assert.equal(await watch.evaluate(el=>el===document.activeElement),true);assert.notEqual(await page.evaluate(()=>document.body.style.overflow),'hidden');
  await watch.click();await popup.waitFor();await page.keyboard.press('Escape');await popup.waitFor({state:'hidden'});assert.equal(await highlights.locator('iframe').count(),0);
  await watch.click();await popup.waitFor();await page.mouse.click(3,3);await popup.waitFor({state:'hidden'});assert.equal(await highlights.locator('iframe').count(),0);
  await highlights.getByRole('link',{name:'See more →',exact:true}).click();await page.waitForURL('**/library#videos');const library=page.getByRole('region',{name:'Video library',exact:true});await library.getByRole('link',{name:/Sunday sermon/}).waitFor();assert.equal(await library.getByRole('link').count(),3);assert.equal(books,0);
  await library.getByRole('button',{name:'HCC highlights',exact:true}).click();await library.getByRole('link',{name:/HCC highlights/}).waitFor();await waitCards(1);assert.equal(await library.getByRole('link').count(),1);
  await library.getByRole('button',{name:'Weekly highlights',exact:true}).click();await library.getByRole('link',{name:/Weekly highlights/}).waitFor();await waitCards(1);assert.equal(await library.getByRole('link').count(),1);
  await library.getByRole('button',{name:'Sermons',exact:true}).click();await library.getByRole('link',{name:/Sunday sermon/}).waitFor();
  await library.getByLabel('Recording month',{exact:true}).selectOption('2026-11');await library.getByText('No recordings in this collection yet. Try another category or month.',{exact:true}).waitFor();await library.getByLabel('Recording month',{exact:true}).selectOption('');
  await library.getByRole('button',{name:'All videos',exact:true}).click();await waitCards(3);await library.getByLabel('Search recordings',{exact:true}).fill('Sunday');await library.getByRole('button',{name:'Search',exact:true}).click();await library.getByRole('link',{name:/Sunday sermon/}).waitFor();await waitCards(1);assert.equal(await library.getByRole('link').count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const before=reads;await library.getByRole('link',{name:/Sunday sermon/}).click();await page.waitForURL('**/live?v=abcdefghijk');await page.getByTitle('Sunday sermon',{exact:true}).waitFor();
  assert.equal(await page.getByLabel('Search recordings',{exact:true}).count(),0);assert.equal(await page.getByRole('link',{name:'Browse video library →',exact:true}).getAttribute('href'),'/library#videos');assert.equal(reads,before,'Live page must not load the full video browser');
  live=true;await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.getByTitle('YouTube Live Stream',{exact:true}).waitFor();
  await page.goto(origin+'/library?collection=Highlights%2FHCC#videos',{waitUntil:'domcontentloaded'});await library.getByRole('link',{name:/HCC highlights/}).waitFor();assert.equal(await library.getByRole('link').count(),1);
  await page.goto(origin+'/admin/media/youtube',{waitUntil:'domcontentloaded'});const row=page.getByRole('form',{name:'Organize HCC highlights',exact:true});await row.getByLabel('Hide on website').check();await row.getByRole('button',{name:'Save organization',exact:true}).click();await row.getByRole('status').filter({hasText:'Website organization saved.'}).waitFor();
  await page.goto(origin,{waitUntil:'domcontentloaded'});await highlights.getByRole('heading',{name:'Weekly highlights',exact:true}).waitFor();assert.equal(await highlights.getByRole('heading',{name:'HCC highlights',exact:true}).count(),0);assert.equal(books,0);
  await highlights.scrollIntoViewIfNeeded();await page.waitForFunction(()=>getComputedStyle(document.querySelector('[aria-labelledby="highlights-heading"]').parentElement).opacity==='1');
  await highlights.screenshot({path:`../.tmp/highlights-home-${width}.png`});assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: admin import and categories; highlight popup without card expansion; close/Escape/backdrop stop playback and restore focus/scroll; mini-player cleanup; mobile/desktop/landscape; Library links, filters, no books requests and live playback.');
}finally{await browser.close();}
