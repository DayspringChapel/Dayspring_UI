import test from 'node:test';
import assert from 'node:assert/strict';
import {groupCommentsByMonth,newestCommentsFirst} from '../lib/commentMonths.js';
test('comments group newest first by month and year, using Lagos calendar boundaries',()=>{
 const comments=[{id:1,postedAt:'2025-11-15T12:00:00Z'},{id:2,postedAt:'2026-10-31T23:30:00Z'},{id:3,postedAt:'2026-11-20T12:00:00Z'},{id:4,postedAt:'2026-10-15T12:00:00Z'},{id:5,postedAt:null}];
 const groups=groupCommentsByMonth(comments);
 assert.deepEqual(groups.map(x=>x.label),['November 2026','October 2026','November 2025','Undated comments']);
 assert.deepEqual(groups[0].comments.map(x=>x.id),[3,2]);
 assert.equal(comments[0].id,1);
 assert.deepEqual(newestCommentsFirst(comments).slice(0,2).map(x=>x.id),[3,2]);
});
test('empty and malformed dates do not drop comments or create invalid month labels',()=>{
 assert.deepEqual(groupCommentsByMonth([]),[]);
 const groups=groupCommentsByMonth([{id:1,postedAt:'bad-date'},{id:2}]);
 assert.equal(groups.length,1);assert.equal(groups[0].label,'Undated comments');assert.equal(groups[0].comments.length,2);
});
