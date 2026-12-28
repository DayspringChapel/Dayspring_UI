import test from 'node:test';
import assert from 'node:assert/strict';
import { noticeIsActive,normalizeSiteNotices,activeSeason,canManageSiteNotices } from '../lib/siteNotices.js';
test('Christmas and banner messages respect exact expiry, schedule and manual disable',()=>{
 const item={enabled:true,startsAt:'2026-12-01T00:00:00+01:00',endsAt:'2026-12-26T00:00:00+01:00'};
 assert.equal(noticeIsActive(item,Date.parse('2026-12-25T22:59:59Z')),true);
 assert.equal(noticeIsActive(item,Date.parse('2026-12-25T23:00:00Z')),false);
 assert.equal(noticeIsActive(item,Date.parse('2026-11-30T22:00:00Z')),false);
 assert.equal(noticeIsActive({...item,enabled:false},Date.parse('2026-12-25T12:00:00Z')),false);
 assert.equal(noticeIsActive({enabled:true}),true);
 assert.equal(noticeIsActive({enabled:true,startsAt:'invalid'}),false);
});

test('seasonal settings keep legacy Christmas schedules and permit independent greeting and decoration',()=>{
 const old=normalizeSiteNotices({christmas:{enabled:true,greeting:'Merry Christmas',startsAt:'2026-12-01T00:00:00Z',endsAt:'2026-12-26T00:00:00Z'},messages:[]});
 assert.equal(old.season.theme,'christmas');assert.equal(old.season.decorateLogo,true);
 for(const theme of ['christmas','new-year','easter'])assert.equal(activeSeason({theme,enabled:true,showGreeting:false,decorateLogo:true}).theme,theme);
 assert.equal(activeSeason({theme:'none',enabled:true}),null);
 assert.equal(normalizeSiteNotices().season.theme,'none');assert.equal(normalizeSiteNotices({includeUpcomingEvents:false}).includeUpcomingEvents,false);
 for(const name of ['churchAdmin','churchMedia','superAdmin'])assert.equal(canManageSiteNotices({role:{name}}),true);
 assert.equal(canManageSiteNotices({role:'Member'}),false);
});
