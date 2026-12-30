// Local fixtures only; never changes production banner messages or events.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.DAYSPRING_SMOKE_ORIGIN||'http://localhost:3000';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw new Error('Local frontend only');
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try {
 for(const [width,role] of [[1280,'churchAdmin'],[390,'churchMedia'],[844,'superAdmin']]) {
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});let actor=role,failSave=true;
  const now=Date.now(),existingId=crypto.randomUUID();
  let settings={season:{theme:'christmas',enabled:true,decorateLogo:true,pageAccents:true,showGreeting:true,greeting:'Remove this Christmas greeting',startsAt:new Date(now-86400000).toISOString(),endsAt:new Date(now+7*86400000).toISOString()},includeUpcomingEvents:true,excludedEventIds:[],messages:[{id:existingId,title:'Existing notice',message:'Existing banner message',enabled:true,link:null,startsAt:null,endsAt:null},{id:crypto.randomUUID(),title:'Stopped notice',message:'Stopped banner message',enabled:false,startsAt:null,endsAt:null},{id:crypto.randomUUID(),title:'Scheduled notice',message:'Future banner message',enabled:true,startsAt:new Date(now+86400000).toISOString(),endsAt:null}]};
  const upcoming={id:crypto.randomUUID(),heading:'Upcoming church service',isPublished:true,eventDate:new Date(now+86400000).toISOString()};
  await context.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};});
  await context.route('**/*',route=>{
   const request=route.request(),url=new URL(request.url()),json=(value,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(value)}),path=url.pathname;
   if(url.origin!==origin)return route.abort();
   if(path==='/api/auth/session')return json({id:'fixture',userName:'Admin',role:actor,legacyChurch:true,permissions:['CanManageLivestream']});
   if(path==='/api/auth/session/activity')return route.fulfill({status:204});
   if(path.endsWith('/site-settings/notices/manage'))return json(settings);
   if(path.endsWith('/site-settings/notices/season')){const body=request.postDataJSON();assert.equal(body.showGreeting,false);assert.equal(body.greeting,'');settings={...settings,season:body};return json(settings);}
   if(path.endsWith('/site-settings/notices/banner')){settings={...settings,...request.postDataJSON()};return json(settings);}
   if(path.includes('/site-settings/notices/banner/events/')){const id=path.split('/').at(-2);const enabled=request.postDataJSON().enabled;settings.excludedEventIds=enabled?settings.excludedEventIds.filter(value=>value!==id):[...settings.excludedEventIds,id];return json(settings);}
   if(path.includes('/site-settings/notices/banner/messages/')){
    if(path.endsWith('/status')){const id=path.split('/').at(-2);settings.messages=settings.messages.map(item=>item.id===id?{...item,enabled:request.postDataJSON().enabled}:item);return json(settings);}
    const body=request.postDataJSON();if(failSave){failSave=false;return json({message:'Synthetic save failure. Please retry.'},400);}
    settings.messages=settings.messages.some(item=>item.id===body.id)?settings.messages.map(item=>item.id===body.id?body:item):[...settings.messages,body];return json(settings);
   }
   if(path.endsWith('/site-settings/notices'))return json({...settings,serverNow:new Date().toISOString()});
   if(path.endsWith('/Events'))return json([upcoming]);
   if(path==='/api/livestream')return json({youTube:{active:false}});
   if(path.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage(),errors=[];page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/admin/banners',{waitUntil:'domcontentloaded'});
  let panel=page.getByRole('region',{name:'Banner service',exact:true});await panel.getByRole('heading',{name:'Existing notice',exact:true}).waitFor();assert.equal(await panel.locator('textarea').count(),0,'List view must not render inline message editors.');
  await panel.getByRole('article',{name:'Stopped notice',exact:true}).getByText('Stopped',{exact:true}).waitFor();await panel.getByRole('article',{name:'Scheduled notice',exact:true}).getByText('Scheduled',{exact:true}).waitFor();
  const create=panel.getByRole('button',{name:'Create message',exact:true});await create.click();let dialog=page.getByRole('dialog',{name:'Create banner message',exact:true});
  await dialog.getByRole('textbox',{name:'Title',exact:true}).fill('Custom notice');await dialog.getByRole('textbox',{name:'Message',exact:true}).fill('Please join our thanksgiving service.');await dialog.getByLabel('Link (optional)',{exact:true}).fill('/events');
  await dialog.getByRole('button',{name:'Create message',exact:true}).click();await dialog.getByRole('alert').filter({hasText:'Synthetic save failure'}).waitFor();assert.equal(await dialog.getByRole('textbox',{name:'Title',exact:true}).inputValue(),'Custom notice');
  await dialog.getByRole('button',{name:'Create message',exact:true}).click();await dialog.waitFor({state:'detached'});assert.equal(await create.evaluate(el=>el===document.activeElement),true);assert.notEqual(await page.evaluate(()=>document.body.style.overflow),'hidden');
  let row=panel.getByRole('article',{name:'Custom notice',exact:true});await row.getByText('Displaying',{exact:true}).waitFor();await row.getByRole('button',{name:'Edit message',exact:true}).click();dialog=page.getByRole('dialog',{name:'Edit banner message',exact:true});await dialog.getByRole('textbox',{name:'Title',exact:true}).fill('Updated notice');await dialog.getByRole('button',{name:'Save message',exact:true}).click();await dialog.waitFor({state:'detached'});
  row=panel.getByRole('article',{name:'Updated notice',exact:true});await row.getByRole('button',{name:'Stop message',exact:true}).click();await row.getByText('Stopped',{exact:true}).waitFor();await row.getByRole('button',{name:'Resume message',exact:true}).click();await row.getByText('Displaying',{exact:true}).waitFor();
  const eventRow=panel.getByRole('article',{name:'Upcoming church service',exact:true});await eventRow.getByRole('button',{name:'Stop announcement',exact:true}).click();await eventRow.getByText('Stopped',{exact:true}).waitFor();
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});let banner=page.getByRole('region',{name:'Church announcements',exact:true});await banner.waitFor();assert.equal(await page.getByRole('status',{name:'Seasonal greeting',exact:true}).count(),0);assert.equal(await page.getByText('Remove this Christmas greeting',{exact:true}).count(),0);
  await page.goto(origin+'/admin/banners',{waitUntil:'domcontentloaded'});panel=page.getByRole('region',{name:'Banner service',exact:true});await panel.getByRole('article',{name:'Upcoming church service',exact:true}).getByRole('button',{name:'Resume announcement',exact:true}).click();
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});banner=page.getByRole('region',{name:'Upcoming events and announcements',exact:true});await banner.getByRole('link',{name:/Upcoming church service/}).waitFor();
  await page.goto(origin+'/admin/seasonal-appearance',{waitUntil:'domcontentloaded'});panel=page.getByRole('region',{name:'Seasonal appearance',exact:true});await panel.getByLabel('Season',{exact:true}).waitFor();assert.equal(await panel.getByText('Show a seasonal banner greeting',{exact:true}).count(),0);
  for(const theme of ['christmas','new-year','easter']){await panel.getByLabel('Season',{exact:true}).selectOption(theme);await panel.getByRole('button',{name:'Save seasonal appearance',exact:true}).click();await panel.getByText(/Seasonal appearance saved/).waitFor();assert.equal(settings.messages.length,4);}
  await page.goto(origin+'/live',{waitUntil:'domcontentloaded'});await page.locator('.public-site[data-season="easter"]').waitFor();assert.equal(await page.locator('[data-season-logo="easter"]').count(),2);const nav=page.getByRole('navigation',{name:'Primary navigation',exact:true});assert.equal(await nav.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(242, 233, 250)');assert.equal(await page.getByRole('status',{name:'Seasonal greeting',exact:true}).count(),0);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  actor='Member';await page.goto(origin+'/admin/banners',{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:/access/i}).waitFor();assert.equal(await page.getByRole('region',{name:'Banner service',exact:true}).count(),0);
  assert.deepEqual(errors,[]);await context.close();console.log(`PASS ${width}px/${role}: message list, create/edit popup and retry, stop/resume, individual event control, no seasonal greeting, seasonal logo/colours and role restrictions.`);
 }
}finally{await browser.close();}
