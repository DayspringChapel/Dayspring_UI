import test from 'node:test';
import assert from 'node:assert/strict';
import { noticeIsActive } from '../lib/siteNotices.js';
test('Christmas and banner messages respect exact expiry, schedule and manual disable',()=>{
 const item={enabled:true,startsAt:'2026-12-01T00:00:00+01:00',endsAt:'2026-12-26T00:00:00+01:00'};
 assert.equal(noticeIsActive(item,Date.parse('2026-12-25T22:59:59Z')),true);
 assert.equal(noticeIsActive(item,Date.parse('2026-12-25T23:00:00Z')),false);
 assert.equal(noticeIsActive(item,Date.parse('2026-11-30T22:00:00Z')),false);
 assert.equal(noticeIsActive({...item,enabled:false},Date.parse('2026-12-25T12:00:00Z')),false);
 assert.equal(noticeIsActive({enabled:true}),true);
 assert.equal(noticeIsActive({enabled:true,startsAt:'invalid'}),false);
});
