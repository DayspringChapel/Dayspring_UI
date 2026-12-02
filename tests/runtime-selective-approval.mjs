import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin='http://localhost:3000';
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const role of ['superAdmin','churchAdmin','churchMedia']){
  const context=await browser.newContext({viewport:{width:role==='superAdmin'?390:1280,height:900},reducedMotion:'reduce'});
  await context.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};});
  let status=5,override=null,policy={approvalRequired:true,youTubeSermonApprovalRequired:true};const writes=[];
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/auth/session')return json({id:'staff',userName:'Staff',role,legacyChurch:true,permissions:['CanViewMediaData','CanReviewContent','CanUploadContent','CanSubmitContent','CanApproveAsAdmin','CanApproveAsSuperAdmin']});
   if(url.pathname.endsWith('/MediaContent/workflow-settings')){if(route.request().method()==='PUT')policy=route.request().postDataJSON();return json(policy);}
   if(url.pathname.endsWith('/MediaContent/video/approval')){const body=route.request().postDataJSON();writes.push(body);override=body.approvalRequired;status=override?5:7;return json({message:override?'Approval restored.':'Approval waived.'});}
   if(url.pathname.endsWith('/MediaContent/video'))return json({status:true,data:{id:'video',title:'YouTube sermon',description:'Sunday message',workflowStatus:status,category:3,contentType:2,youtubeUrl:'https://youtu.be/abcdefghijk',approvalRequiredOverride:override}});
   if(url.pathname.startsWith('/api/'))return json([]);
   return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(60000);page.on('pageerror',error=>console.log('Page error:',error.message));await page.goto(`${origin}/admin/media/detail?id=video`,{waitUntil:'domcontentloaded'});console.log('Opened details:',role);
  await page.getByRole('heading',{name:'YouTube sermon',exact:true}).waitFor();
  const controls=page.getByLabel('Content approval controls');
  if(role==='superAdmin'){
   await controls.getByRole('textbox',{name:'Reason (optional)'}).fill('Trusted sermon recording');
   await controls.getByRole('button',{name:'Waive approval for this item',exact:true}).click();
   await controls.getByRole('button',{name:'Restore approval for this item',exact:true}).waitFor();
   await controls.getByRole('button',{name:'Restore approval for this item',exact:true}).click();
   await controls.getByRole('button',{name:'Waive approval for this item',exact:true}).waitFor();
   assert.deepEqual(writes.map(x=>x.approvalRequired),[false,true]);assert.equal(writes[0].comment,'Trusted sermon recording');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.goto(`${origin}/admin/workflow`,{waitUntil:'domcontentloaded'});
   await page.getByRole('button',{name:'Waive approval for YouTube sermons',exact:true}).click();
   await page.getByRole('button',{name:'Restore approval for YouTube sermons',exact:true}).waitFor();
   assert.equal(policy.approvalRequired,true);assert.equal(policy.youTubeSermonApprovalRequired,false);
   await page.getByRole('button',{name:'Restore approval for YouTube sermons',exact:true}).click();
   await page.getByRole('button',{name:'Waive approval for YouTube sermons',exact:true}).waitFor();assert.equal(policy.youTubeSermonApprovalRequired,true);
  }else assert.equal(await controls.count(),0);
  await context.close();
 }
 console.log('PASS: Superadmin can waive and restore an item with a reason on mobile; Admin and Media cannot see the controls.');
}finally{await browser.close();}
