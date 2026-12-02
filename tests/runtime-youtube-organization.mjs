import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const role of ['superAdmin','churchMedia','churchAdmin']){
  const context=await browser.newContext({viewport:{width:role==='superAdmin'?390:1280,height:950},reducedMotion:'reduce'});
  await context.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};const media=window.matchMedia.bind(window);window.matchMedia=query=>query==='(display-mode: standalone)'?{matches:true,media:query,addEventListener(){},removeEventListener(){}}:media(query);});
  let save=null,synced=false,reads=0;const video={videoId:'lmnopqrstuv',title:'Sunday source title',folder:'Services/Sunday Sermon',serviceDate:'2026-12-05T23:00:00Z',publishedAt:'2026-12-06T12:00:00Z',available:true,hidden:false,sortOrder:0};
  await context.route('**/*',route=>{const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/auth/session')return json({id:'staff',userName:'Staff',role,legacyChurch:true,permissions:['CanViewMediaData','CanUploadContent','CanReviewContent','CanSubmitContent']});
   if(url.pathname.endsWith('/video-library/manage/list')){reads++;return json({items:[video],total:1,folders:[video.folder],sync:{status:'Updated',imported:1}});}
   if(url.pathname.endsWith('/video-library/manage/lmnopqrstuv')){save=route.request().postDataJSON();Object.assign(video,{folder:save.folder,displayTitle:save.title,serviceDate:save.serviceDate,sortOrder:save.sortOrder,hidden:save.hidden});return json({message:'Website organization saved.'});}
   if(url.pathname.endsWith('/video-library/manage/sync')){synced=true;return json({message:'Channel sync requested.'});}
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();});
  const page=await context.newPage();page.setDefaultTimeout(60000);await page.goto(`${origin}/admin/media/youtube`,{waitUntil:'domcontentloaded'});
  if(role==='churchAdmin'){await page.getByText('This area is available to Church Media and Superadmin.',{exact:true}).waitFor();assert.equal(reads,0);}
  else{
   const form=page.getByRole('form',{name:'Organize Sunday source title'});await form.waitFor();assert.equal(await form.getByLabel('Service date (optional)').inputValue(),'2026-12-06');
   await form.getByLabel('Website title (optional)').fill('A custom website title');await form.getByLabel('Folder / category').fill('Services/Conferences/Thanksgiving');await form.getByLabel('Display order').fill('-2');await form.getByLabel('Hide on website').check();
   await form.getByRole('button',{name:'Save organization',exact:true}).click();await form.getByText('Website organization saved.',{exact:true}).waitFor();assert.equal(save.folder,'Services/Conferences/Thanksgiving');assert.equal(save.sortOrder,-2);assert.equal(save.hidden,true);assert.equal(save.serviceDate,'2026-12-06T00:00:00+01:00');
   await page.getByRole('button',{name:'Sync all channel videos',exact:true}).click();await page.getByText('Channel sync requested.',{exact:true}).waitFor();assert.equal(synced,true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  await context.close();
 }
 console.log('PASS: Media/Superadmin video organization, custom folders/title/date/order/hide, church timezone date round-trip, background sync, PWA/mobile layout and Admin exclusion.');
}finally{await browser.close();}
