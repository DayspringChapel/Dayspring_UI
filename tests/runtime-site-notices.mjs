// Local fixture settings; does not modify production settings or social accounts.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const [width,role] of [[1280,'churchMedia'],[390,'superAdmin']]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});let actor=role,expire=false,offline=false,saves=0;
  let settings={christmas:{enabled:true,startsAt:new Date(Date.now()-86400000).toISOString(),endsAt:new Date(Date.now()+86400000).toISOString(),greeting:'Merry Christmas, Dayspring family!'},messages:[]};
  await context.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};});
  await context.route('**/*',route=>{
   const request=route.request(),url=new URL(request.url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/auth/session')return json({id:'fixture-user',userName:'Media',role:actor,legacyChurch:true,permissions:['CanManageLivestream']});
   if(url.pathname==='/api/auth/session/activity')return route.fulfill({status:204});
   if(url.pathname.endsWith('/site-settings/notices/manage'))return json(settings);
   if(url.pathname.endsWith('/site-settings/notices')){
    if(request.method()==='PUT'){saves++;settings=request.postDataJSON();assert.deepEqual(Object.keys(settings).sort(),['christmas','messages']);return json(settings);}
    if(offline)return route.abort();
    if(expire){settings.christmas.endsAt=new Date(Date.now()+1800).toISOString();expire=false;offline=true;}
    return json({...settings,messages:settings.messages.filter(item=>item.enabled),serverNow:new Date().toISOString()});
   }
   if(url.pathname==='/api/livestream')return json({youTube:{active:false}});
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage(),errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/admin/settings',{waitUntil:'domcontentloaded'});
  const panel=page.getByRole('region',{name:'Website banners and greetings',exact:true});await panel.waitFor();
  await panel.getByRole('button',{name:'Add banner message',exact:true}).click();
  const message=panel.getByRole('region',{name:'Banner message 1',exact:true});
  await message.getByLabel('Title',{exact:true}).fill('Welcome home');await message.getByLabel('Message',{exact:true}).fill('Join us for our Christmas thanksgiving service.');
  await message.getByLabel('Publish this message',{exact:true}).check();await message.getByLabel('Link (optional)',{exact:true}).fill('/events');
  await panel.getByRole('button',{name:'Save banners & greetings',exact:true}).click();await panel.getByText(/Christmas and banner settings saved/).waitFor();assert.equal(saves,1);
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});
  const christmas=page.getByRole('status',{name:'Christmas greeting',exact:true});await christmas.getByText('Merry Christmas, Dayspring family!',{exact:true}).waitFor();
  const banner=page.getByRole('region',{name:'Church announcements',exact:true});await banner.getByRole('link',{name:/Welcome home/}).waitFor();assert.equal(await banner.getByRole('link',{name:/Welcome home/}).getAttribute('href'),'/events');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  expire=true;await page.reload({waitUntil:'domcontentloaded'});await christmas.waitFor();await christmas.waitFor({state:'detached',timeout:10000});assert.ok(offline,'Christmas must expire without requiring another successful network read.');
  offline=false;actor='churchAdmin';await page.goto(origin+'/admin/settings',{waitUntil:'domcontentloaded'});await page.getByText('Settings',{exact:true}).first().waitFor();assert.equal(await panel.count(),0);
  assert.deepEqual(errors,[]);await context.close();console.log(`PASS ${width}px/${role}: banner editing, publish, message link, Christmas greeting, automatic offline expiry and role-restricted settings.`);
 }
}finally{await browser.close();}
