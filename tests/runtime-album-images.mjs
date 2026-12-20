// Local fixture data only: never deletes production albums or Cloudinary assets.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.DAYSPRING_PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.DAYSPRING_SMOKE_ORIGIN || 'http://localhost:3000';
if (!['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) throw new Error('Use a local frontend.');
const browser = await chromium.launch({ headless: true, executablePath: process.env.DAYSPRING_CHROMIUM });
try {
 for (const width of [1280, 390]) {
  const context = await browser.newContext({ viewport: { width, height: 950 } });
  context.setDefaultTimeout(30000);
  await context.addInitScript(() => { const get = Storage.prototype.getItem; Storage.prototype.getItem = function(key) { return key.startsWith('dayspring_tour_seen_') ? '1' : get.call(this,key); }; });
  const album = { id: crypto.randomUUID(), albumName: 'Gallery fixture', albumYear: '2026-12-20', description: 'Test photos', images: Array.from({length: 5}, () => ({ id: crypto.randomUUID(), imageUrlLink: '/about-us1.png' })) };
  let deletes = 0, fail = true, readOnly = false;
  await context.route('**/*', route => {
   const request = route.request(), url = new URL(request.url());
   const json = (value, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) });
   if (url.origin !== origin) return route.abort();
   if (url.pathname === '/api/auth/session') return json({ id:'staff', userName:'Admin', role:'churchAdmin', legacyChurch:true, permissions: readOnly ? ['CanManageAlbum'] : ['CanManageAlbum', 'CanManageImage', 'CanViewMediaData'] });
   if (url.pathname === '/api/auth/session/activity') return route.fulfill({status:204});
   const path = url.pathname.toLowerCase();
   if (path.endsWith('/albums')) return json({status:true,data:[album]});
   if (path.endsWith('/images/delete-multiple')) {
    deletes++;const ids=request.postDataJSON().imageIds;assert.equal(ids.length,2);
    if(fail){fail=false;const removed=ids[0];album.images=album.images.filter(image=>image.id!==removed);return json({success:[removed],failed:[ids[1]]});}
    album.images=album.images.filter(image=>!ids.includes(image.id));return json({success:ids,failed:[]});
   }
   if (/\/images\/[^/]+\/delete$/.test(path)) { deletes++;const id=path.split('/').at(-2);album.images=album.images.filter(image=>image.id!==id);return json({status:true,message:'Image deleted'}); }
   if(url.pathname.startsWith('/api/'))return json([]);
   return route.continue();
  });
  const page = await context.newPage(), errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/admin/content',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Manage images',exact:true}).click();
  const images=page.getByRole('region',{name:'Images in Gallery fixture'});
  await images.getByRole('checkbox',{name:'Select image 1',exact:true}).check();
  await images.getByRole('checkbox',{name:'Select image 2',exact:true}).check();
  await images.getByRole('button',{name:'Delete selected (2)',exact:true}).click();
  await page.getByRole('dialog',{name:'Delete selected images',exact:true}).getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(deletes,0);
  await images.getByRole('button',{name:'Delete selected (2)',exact:true}).click();
  await page.getByRole('dialog',{name:'Delete selected images',exact:true}).getByRole('button',{name:'Delete 2 images',exact:true}).click();
  await images.getByText('4 images · 1 selected',{exact:true}).waitFor();
  await images.getByRole('button',{name:'Delete selected (1)',exact:true}).click();
  await page.getByRole('dialog',{name:'Delete image',exact:true}).getByRole('button',{name:'Delete image',exact:true}).click();
  await images.getByText('3 images · 0 selected',{exact:true}).waitFor();
  await images.getByRole('button',{name:'Delete image 1',exact:true}).click();
  await page.getByRole('dialog',{name:'Delete image',exact:true}).getByRole('button',{name:'Delete image',exact:true}).click();
  await images.getByText('2 images · 0 selected',{exact:true}).waitFor();
  await images.getByRole('button',{name:'Select all images',exact:true}).click();
  await images.getByRole('button',{name:'Clear selection',exact:true}).click();
  assert.ok(await images.getByRole('button',{name:'Delete selected (0)',exact:true}).isDisabled());
  await images.getByRole('button',{name:'Select all images',exact:true}).click();
  await images.getByRole('button',{name:'Delete selected (2)',exact:true}).click();
  await page.getByRole('dialog',{name:'Delete selected images',exact:true}).getByRole('button',{name:'Delete 2 images',exact:true}).click();
  await images.getByText('No images in this album yet.',{exact:true}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Manage images',exact:true}).count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  readOnly=true;await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Manage images',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:/^Delete selected/}).count(),0);
  assert.deepEqual(errors,[]);await context.close();
  console.log(`PASS ${width}px: single/bulk delete, cancel, partial failure and retry, select all/clear, empty album retained, permission gating and no horizontal overflow.`);
 }
} finally { await browser.close(); }
