import test from 'node:test';
import assert from 'node:assert/strict';
import {VIDEO_COLLECTIONS,VIDEO_FOLDERS,videoCollectionLabel} from '../lib/videoCollections.js';
test('public categories expose sermons and both highlight types while retaining stored services folders',()=>{
 assert.equal(videoCollectionLabel('Services/Sunday Sermon'),'Sermons · Sunday Sermon');
 assert.equal(videoCollectionLabel('Highlights/HCC'),'Highlights · HCC');
 assert.ok(VIDEO_COLLECTIONS.some(x=>x.label==='Weekly highlights'));
 assert.ok(VIDEO_FOLDERS.includes('Highlights/Weekly highlights'));
});
