// Synthetic local fixtures; no Instagram account, album or production data is changed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
const photos=Array.from({length:27},(_,i)=>({id:String(i),url:'/about-us1.png',title:i===0?'Sunday worship':i===1?'Community celebration':`Church moment ${i}`,description:'Together in faith and fellowship.',albumId:i%2?'instagram':'services',album:i%2?'Instagram':'Services',date:i<25?'2026-12-01T10:00:00Z':'2026-11-01T10:00:00Z',source:i%2?'instagram':'storage',permalink:i%2?'https://www.instagram.com/p/test/':null}));
try{
 for(const viewport of [{width:390,height:844},{width:1280,height:950},{width:844,height:390}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce'});let state='Connected',failed=false;
  await context.addInitScript(()=>{const media=window.matchMedia.bind(window);window.matchMedia=query=>query==='(display-mode: standalone)'?{matches:true,media:query,addEventListener(){},removeEventListener(){}}:media(query);});
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(url.origin!==origin)return route.abort();
   if(url.pathname.endsWith('/photo-library')){
    if(failed)return route.fulfill({status:400,contentType:'application/json',body:'{"message":"Fixture unavailable"}'});
    const params=url.searchParams;let items=state==='Unavailable'?photos.filter(x=>x.source==='storage'):photos;
    items=items.filter(x=>(!params.get('source')||x.source===params.get('source'))&&(!params.get('album')||x.albumId===params.get('album'))&&(!params.get('month')||x.date.startsWith(params.get('month')))&&(!params.get('search')||(x.title+' '+x.album).toLowerCase().includes(params.get('search').toLowerCase())));
    const page=Number(params.get('page')||1);return json({items:items.slice((page-1)*24,page*24),total:items.length,page,pageSize:24,albums:[{id:'services',title:'Services'},{id:'instagram',title:'Instagram'}],months:['2026-12','2026-11'],instagramState:state});
   }
   if(url.pathname==='/api/livestream')return json({youTube:{active:false}});
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/gallery',{waitUntil:'domcontentloaded'});
  const library=page.getByRole('region',{name:'Photo library'});await library.getByRole('button',{name:'View photo: Sunday worship',exact:true}).waitFor();
  assert.equal(await library.getByRole('button',{name:/^View photo:/}).count(),24);
  const opener=library.getByRole('button',{name:'View photo: Sunday worship',exact:true});await opener.click();const viewer=page.getByRole('dialog',{name:'Photo viewer'});await viewer.waitFor();assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
  await viewer.getByRole('button',{name:'Next photo',exact:true}).click();await viewer.getByRole('heading',{name:'Community celebration',exact:true}).waitFor();assert.equal(await viewer.getByRole('link',{name:'View Instagram post ↗'}).getAttribute('href'),'https://www.instagram.com/p/test/');
  await page.keyboard.press('ArrowLeft');await viewer.getByRole('heading',{name:'Sunday worship',exact:true}).waitFor();await page.keyboard.press('Escape');await viewer.waitFor({state:'hidden'});assert.equal(await opener.evaluate(el=>el===document.activeElement),true);assert.notEqual(await page.evaluate(()=>document.body.style.overflow),'hidden');
  await library.getByRole('navigation',{name:'Photo pages'}).getByRole('button',{name:'Next',exact:true}).click();await library.getByText('Page 2 of 2',{exact:true}).waitFor();assert.equal(await library.getByRole('button',{name:/^View photo:/}).count(),3);
  await library.getByRole('button',{name:'Instagram',exact:true}).click();await library.getByRole('button',{name:'View photo: Community celebration',exact:true}).waitFor();assert.equal(await library.getByRole('button',{name:'View photo: Sunday worship',exact:true}).count(),0);
  await library.getByRole('button',{name:'All photos',exact:true}).click();await library.getByLabel('Photo album',{exact:true}).selectOption('services');await library.getByLabel('Photo month',{exact:true}).selectOption('2026-11');await library.getByRole('button',{name:'View photo: Church moment 26',exact:true}).waitFor();assert.equal(await library.getByRole('button',{name:/^View photo:/}).count(),1);
  await library.getByLabel('Photo album',{exact:true}).selectOption('');await library.getByLabel('Photo month',{exact:true}).selectOption('');await library.getByLabel('Search photos',{exact:true}).fill('Sunday');await library.getByRole('button',{name:'Search',exact:true}).click();await library.getByRole('button',{name:'View photo: Sunday worship',exact:true}).waitFor();assert.equal(await library.getByRole('button',{name:/^View photo:/}).count(),1);
  await library.getByLabel('Search photos',{exact:true}).fill('missing-photo');await library.getByRole('button',{name:'Search',exact:true}).click();await library.getByRole('heading',{name:'No photos found'}).waitFor();
  state='Unavailable';await library.getByRole('button',{name:'Show all photos',exact:true}).click();await library.getByRole('button',{name:'View photo: Sunday worship',exact:true}).waitFor();await library.getByRole('button',{name:'Instagram',exact:true}).click();await library.getByText(/Instagram photos are temporarily unavailable/).waitFor();
  state='Connected';await library.getByRole('button',{name:'All photos',exact:true}).click();await library.getByRole('button',{name:'View photo: Community celebration',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await library.scrollIntoViewIfNeeded();await page.screenshot({path:`../.tmp/photo-library-${viewport.width}.png`,fullPage:true});
  failed=true;await page.reload({waitUntil:'domcontentloaded'});await library.getByRole('alert').waitFor();failed=false;await library.getByRole('button',{name:'Try again',exact:true}).click();await library.getByRole('button',{name:'View photo: Sunday worship',exact:true}).waitFor();
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: combined stored/Instagram photos, album/month/source/search filters, pagination, full-size viewer, keyboard navigation and focus restoration, unavailable Instagram fallback, retry, mobile/PWA and landscape without overflow.');
}finally{await browser.close();}
