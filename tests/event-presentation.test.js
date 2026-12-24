import test from 'node:test';
import assert from 'node:assert/strict';
import { eventVideos, eventDateLabels } from '../lib/eventPresentation.js';

test('event dates and times consistently use church time across day boundaries', () => {
    const event = {eventDate:'2026-12-16T23:30:00Z'};
    assert.deepEqual(eventDateLabels(event), {date:'17 December 2026',time:'12:30 AM WAT',value:'2026-12-16T23:30:00.000Z'});
    assert.equal(eventDateLabels({eventDate:'invalid'}).value,null);
    assert.equal(eventDateLabels({}).time,'Time to be announced');
});

test('attached event videos remain playable without duplicating a featured YouTube video', () => {
    const attachment = {id:'trailer',purpose:'Trailer',youtubeUrl:'https://www.youtube.com/watch?v=abcdefghijk'};
    const event = {highlightYoutubeUrl:'https://youtu.be/abcdefghijk',videos:[attachment,{id:'uploaded',videoUrl:'https://example.test/video.mp4'},{id:'empty'}]};
    assert.deepEqual(eventVideos(event).map(video=>video.id),['trailer','uploaded']);
    assert.equal(event.videos.length,3);
    assert.equal(eventVideos({heading:'Event',highlightVideoUrl:'https://example.test/clip.mp4'})[0].title,'Event');
});
