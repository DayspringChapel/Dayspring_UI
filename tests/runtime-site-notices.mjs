// Local fixtures only; does not change production banners, branding or social settings.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try {
 for(const [width,role] of [[1280,'churchAdmin'],[390,'churchMedia'],[844,'superAdmin']]) {
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});let actor=role,expire=false,offline=false;
  let settings={season:{theme:'none',enabled:false,decorateLogo:true,pageAccents:true,showGreeting:false,greeting:'',startsAt:null,endsAt:null},includeUpcomingEvents:true,messages:[]};
  const upcoming={id:'fixture-event',heading:'Upcoming church service',isPublished:true,eventDate:new Date(Date.now()+86400000).toISOString()};
  await context.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};});
  await context.route('**/*',route=>{
   const request=route.request(),url=new URL(request.url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/auth/session')return json({id:'fixture',userName:'Admin',role:actor,legacyChurch:true,permissions:['CanManageLivestream']});
   if(url.pathname==='/api/auth/session/activity')return route.fulfill({status:204});
   if(url.pathname.endsWith('/site-settings/notices/manage'))return json(settings);
   if(url.pathname.endsWith('/site-settings/notices/season')){const body=request.postDataJSON();assert.equal(body.messages,undefined);settings={...settings,season:body};return json(settings);}
   if(url.pathname.endsWith('/site-settings/notices/banner')){const body=request.postDataJSON();assert.equal(body.season,undefined);settings={...settings,...body};return json(settings);}
   if(url.pathname.endsWith('/site-settings/notices')){
    if(offline)return route.abort();
    if(expire){settings.season.endsAt=new Date(Date.now()+1800).toISOString();expire=false;offline=true;}
    return json({...settings,serverNow:new Date().toISOString()});
   }
   if(url.pathname.endsWith('/Events'))return json([upcoming]);
   if(url.pathname==='/api/livestream')return json({youTube:{active:false}});
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage(),errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
  for(const theme of ['christmas','new-year','easter']) {
   await page.goto(origin+'/admin/seasonal-appearance',{waitUntil:'domcontentloaded'});
   const panel=page.getByRole('region',{name:'Seasonal appearance',exact:true});await panel.waitFor();
   await panel.getByLabel('Season',{exact:true}).selectOption(theme);
   if(theme==='new-year'){await panel.getByLabel('Show a seasonal banner greeting',{exact:true}).check();await panel.getByRole('textbox',{name:'Seasonal greeting',exact:true}).fill('Happy New Year, Dayspring family!');}
   else await panel.getByLabel('Show a seasonal banner greeting',{exact:true}).uncheck();
   await panel.getByRole('button',{name:'Save seasonal appearance',exact:true}).click();await panel.getByText(/Seasonal appearance saved/).waitFor();
   await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});
   await page.locator(`.public-site[data-season="${theme}"]`).waitFor();assert.equal(await page.locator(`[data-season-logo="${theme}"]`).count(),2);
   assert.equal(await page.getByRole('status',{name:'Seasonal greeting',exact:true}).count(),theme==='new-year'?1:0);
   assert.ok(await page.getByRole('navigation',{name:'Primary navigation',exact:true}).getByRole('img',{name:'DaySpring Chapel',exact:true}).isVisible());
   await page.locator('.public-site > header').screenshot({path:`../.tmp/season-${theme}-${width}.png`});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  await page.goto(origin+'/admin/banners',{waitUntil:'domcontentloaded'});
  let panel=page.getByRole('region',{name:'Banner service',exact:true});await panel.getByRole('button',{name:'Add banner message',exact:true}).click();
  const message=panel.getByRole('region',{name:'Banner message 1',exact:true});
  await message.getByLabel('Title',{exact:true}).fill('Service notice');await message.getByLabel('Message',{exact:true}).fill('Welcome to our thanksgiving service.');await message.getByLabel('Publish this message',{exact:true}).check();await message.getByLabel('Link (optional)',{exact:true}).fill('/events');
  await panel.getByLabel('Automatically announce upcoming events',{exact:true}).uncheck();await panel.getByRole('button',{name:'Save banner service',exact:true}).click();await panel.getByText(/Banner service saved/).waitFor();assert.equal(settings.season.theme,'easter');
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});await page.getByRole('region',{name:'Church announcements',exact:true}).getByRole('link',{name:/Service notice/}).waitFor();
  await page.goto(origin+'/admin/banners',{waitUntil:'domcontentloaded'});panel=page.getByRole('region',{name:'Banner service',exact:true});await panel.getByLabel('Automatically announce upcoming events',{exact:true}).check();await panel.getByRole('button',{name:'Save banner service',exact:true}).click();await panel.getByText(/Banner service saved/).waitFor();
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});let banner=page.getByRole('region',{name:'Upcoming events and announcements',exact:true});await banner.getByRole('link',{name:/Upcoming church service/}).waitFor();await banner.getByRole('button',{name:'Next event announcement',exact:true}).click();await banner.getByRole('link',{name:/Service notice/}).waitFor();
  expire=true;await page.reload({waitUntil:'domcontentloaded'});await page.locator('.public-site[data-season="easter"]').waitFor();await page.locator('.public-site[data-season]').waitFor({state:'detached',timeout:10000});assert.equal(await page.locator('[data-season-logo]').count(),0);
  offline=false;actor='Member';await page.goto(origin+'/admin/banners',{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:/access/i}).waitFor();assert.equal(await page.getByRole('region',{name:'Banner service',exact:true}).count(),0);
  assert.deepEqual(errors,[]);await context.close();console.log(`PASS ${width}px/${role}: all 3 themes, decorated header/footer logos, optional greeting, standalone banner editing, automatic events, offline expiry, role restriction and no overflow.`);
 }
} finally {await browser.close();}
