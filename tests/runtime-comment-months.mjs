import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.DAYSPRING_PLAYWRIGHT_MODULE||'playwright');
const origin='http://localhost:3000';
const browser=await chromium.launch({headless:true,executablePath:process.env.DAYSPRING_CHROMIUM});
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});
  await context.addInitScript(()=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(key){return key.startsWith('dayspring_tour_seen_')?'1':get.call(this,key);};});
  const comments=[{id:'older',authorName:'Visitor',text:'October prayer',postedAt:'2026-10-14T10:00:00Z',source:'Website',status:'Pending',videoId:'abcdefghijk'},{id:'newer',authorName:'Friend',text:'November message',postedAt:'2026-11-20T10:00:00Z',source:'YouTube',status:'Approved',videoId:'abcdefghijk'}];let approved=false;
  await context.route('**/*',route=>{
   const url=new URL(route.request().url()),json=value=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(value)});
   if(url.origin!==origin)return route.abort();
   if(url.pathname==='/api/auth/session')return json({id:'staff',userName:'Staff',role:'superAdmin',legacyChurch:true,permissions:['CanManageComments','CanModerateComments','CanViewMediaData']});
   if(url.pathname==='/api/livestream')return json({youTube:{active:true,url:'https://youtu.be/abcdefghijk'}});
   if(url.pathname.endsWith('/Comments/older/status')){comments[0].status=route.request().postDataJSON().status;approved=true;return json({message:'Comment approved'});}
   if(url.pathname.endsWith('/Comments/moderation/counts'))return json({pending:comments.filter(x=>x.status==='Pending').length,hidden:0});
   if(url.pathname.endsWith('/Comments/moderation'))return json(comments.filter(x=>!url.searchParams.get('status')||x.status===url.searchParams.get('status')));
   if(url.pathname.startsWith('/api/live-engagement/')){
    if(url.pathname.endsWith('/comments')){
     if(route.request().method()==='POST')comments.push({id:'posted',authorName:'Anonymous1',text:route.request().postDataJSON().text,postedAt:'2026-11-29T10:00:00Z',source:'Website',status:'Approved',videoId:'abcdefghijk'});
     return json({comments,sharingState:'Connected',message:'Comment posted.'});
    }
    return json({counts:{like:0,heart:0,amen:0,clap:0,joy:0},mine:[]});
   }
   if(url.pathname.startsWith('/api/'))return json([]);return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${origin}/live`,{waitUntil:'domcontentloaded'});
  let months=page.getByRole('region',{name:'Comments by month'});await months.locator('summary').first().waitFor();
  assert.deepEqual(await months.locator('summary').allTextContents(),['November 20261 comment','October 20261 comment']);
  assert.equal(await months.locator('details').first().getAttribute('open'),'');assert.equal(await months.locator('details').nth(1).getAttribute('open'),null);
  await months.locator('summary').nth(1).click();await page.getByText('October prayer',{exact:true}).waitFor({state:'visible'});
  await page.getByRole('textbox',{name:'Your name (required)',exact:true}).fill('Grace');await page.getByRole('textbox',{name:'Add a comment'}).fill('Amen from the website');await page.getByRole('button',{name:'Post comment',exact:true}).click();await page.getByText('Amen from the website',{exact:true}).waitFor({state:'visible'});
  assert.equal(await months.locator('summary').first().textContent(),'November 20262 comments');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.goto(`${origin}/admin/comments`,{waitUntil:'domcontentloaded'});await months.locator('summary').first().waitFor();
  await months.locator('summary').nth(1).click();const older=months.locator('article').filter({hasText:'October prayer'});await older.getByRole('button',{name:'Approve',exact:true}).click();await older.getByText('Approved',{exact:true}).waitFor();assert.equal(approved,true);
  await page.getByRole('tab',{name:/Needs review/}).click();await page.getByText('Nothing is waiting for review.',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await context.close();
 }
 console.log('PASS: public/admin monthly groups, newest first, older-month expansion, live posting/count refresh, moderation/status filters and mobile layout.');
}finally{await browser.close();}
