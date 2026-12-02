import test from 'node:test';
import assert from 'node:assert/strict';
import {imminentEvents,nextImminentEvent,eventLastDayEnds,eventCountdown} from '../lib/upcomingEvents.js';
const now=Date.parse('2026-12-02T12:00:00Z');
const event=(days,extra={})=>({id:String(days),eventDate:new Date(now+days*86400000).toISOString(),isPublished:true,...extra});
test('published, unarchived events within fourteen days appear nearest first without changing the source array',()=>{
 const events=[event(14),event(15),event(-1),event(1,{isPublished:false}),event(2,{isArchived:true}),event(9),event(3),{isPublished:true,eventDate:'invalid'}];
 assert.deepEqual(imminentEvents(events,now).map(x=>x.id),['3','9','14']);assert.equal(events[0].id,'14');assert.equal(nextImminentEvent(events,now).id,'3');
 assert.equal(nextImminentEvent([event(15)],now),null);
});
test('the alert persists after the start time, through the final church calendar day, then disappears',()=>{
 const today={id:'today',isPublished:true,eventDate:'2026-12-02T08:00:00Z'};
 const end=Date.parse('2026-12-02T23:00:00Z');
 assert.equal(eventLastDayEnds(today),end);
 assert.equal(nextImminentEvent([today],end-1).id,'today');assert.equal(nextImminentEvent([today],end),null);
});
test('church midnight and month/year boundaries are independent of the viewer timezone',()=>{
 const late={id:'late',isPublished:true,eventDate:'2026-12-31T23:30:00Z'};
 assert.equal(eventLastDayEnds(late),Date.parse('2027-01-01T23:00:00Z'));
 assert.equal(nextImminentEvent([late],Date.parse('2027-01-01T20:00:00Z')).id,'late');
});
test('explicit multi-day data uses the final day and invalid end dates fall back to the event day',()=>{
 const range=event(-2,{endDate:'2026-12-04T17:00:00Z'});assert.equal(nextImminentEvent([range],now).id,'-2');assert.equal(eventLastDayEnds(range),Date.parse('2026-12-04T23:00:00Z'));
 assert.equal(eventLastDayEnds(event(2,{endDate:'invalid'})),eventLastDayEnds(event(2)));
});
test('countdown updates days through seconds and never becomes negative',()=>{
 assert.equal(eventCountdown(new Date(now+90061000).toISOString(),now),'1d 1h 1m 1s');assert.equal(eventCountdown(new Date(now-1000).toISOString(),now),'Starting now');
});
