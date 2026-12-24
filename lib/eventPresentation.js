import { extractYouTubeId } from './youtube.js';

export function eventVideos(event) {
    const videos = (event.videos || []).filter(video => extractYouTubeId(video.youtubeUrl) || video.videoUrl);
    if (extractYouTubeId(event.highlightYoutubeUrl) || event.highlightVideoUrl) {
        const duplicate = videos.some(video => (extractYouTubeId(event.highlightYoutubeUrl) && extractYouTubeId(video.youtubeUrl) === extractYouTubeId(event.highlightYoutubeUrl)) || (event.highlightVideoUrl && video.videoUrl === event.highlightVideoUrl));
        if (!duplicate) videos.unshift({ id: 'featured', title: event.heading || event.title || 'Event video', purpose: event.videoPurpose || 'Highlight', youtubeUrl: event.highlightYoutubeUrl, videoUrl: event.highlightVideoUrl });
    }
    return videos;
}

export function eventDateLabels(event) {
    const value = event.eventDate || event.datetime || event.date;
    const date = new Date(value || '');
    if (!Number.isFinite(date.getTime())) return { date: 'Date to be announced', time: 'Time to be announced', value: null };
    return {
        date: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' }).format(date),
        time: new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' }).format(date).toUpperCase() + ' WAT',
        value: date.toISOString(),
    };
}
