import test from 'node:test';
import assert from 'node:assert/strict';
import { clampMiniPlayer } from '../lib/miniPlayerPosition.js';
test('dragging stays inside every edge of the viewport',()=>{
 const size={width:380,height:214},viewport={width:1280,height:950};
 assert.deepEqual(clampMiniPlayer({x:-500,y:-500},size,viewport),{x:12,y:12});
 assert.deepEqual(clampMiniPlayer({x:5000,y:5000},size,viewport),{x:888,y:724});
 assert.deepEqual(clampMiniPlayer({x:400,y:300},size,viewport),{x:400,y:300});
});
test('screen rotation and zoom offsets keep the player reachable',()=>{
 assert.deepEqual(clampMiniPlayer({x:900,y:700},{width:366,height:206},{width:390,height:844}),{x:12,y:626});
 assert.deepEqual(clampMiniPlayer({x:0,y:0},{width:200,height:113},{left:100,top:200,width:390,height:400}),{x:112,y:212});
});
