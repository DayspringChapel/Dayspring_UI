import Image from '@/components/PublicImage';
import Link from 'next/link';
import VideoEmbed from '@/components/VideoEmbed';
import { extractYouTubeId } from '@/lib/youtube';
import styles from './EventMediaDisplay.module.css';

export default function EventMediaDisplay({ event, compact = false }) {
    const title = event.heading || event.title || 'Event';
    const flyer = event.eventImage;
    const videos = (event.videos || []).filter(video => extractYouTubeId(video.youtubeUrl) || video.videoUrl);
    if (extractYouTubeId(event.highlightYoutubeUrl) || event.highlightVideoUrl) {
        const duplicate = videos.some(video => (event.highlightYoutubeUrl && video.youtubeUrl === event.highlightYoutubeUrl) || (event.highlightVideoUrl && video.videoUrl === event.highlightVideoUrl));
        if (!duplicate) videos.unshift({ id: 'featured', title, purpose: event.videoPurpose || 'Highlight', youtubeUrl: event.highlightYoutubeUrl, videoUrl: event.highlightVideoUrl });
    }
    if (!flyer && !videos.length) return null;
    const displayedVideos = compact ? videos.slice(0, 1) : videos;
    return <section className={styles.section} aria-label={`Media for ${title}`}>
        <div className={styles.heading}><div><p className={styles.eyebrow}>Take a closer look</p><h2>{compact ? title : 'Event media'}</h2><p>View the flyer{videos.length ? ' and watch the event videos' : ''}.</p></div>{compact && <Link href={`/content/event/${event.id}`}>View event details →</Link>}</div>
        <div className={`${styles.grid} ${flyer && videos.length ? styles.withVideo : ''}`}>
            {flyer && <figure className={styles.flyer}>
                <a href={flyer} target="_blank" rel="noopener noreferrer" aria-label={`Open full flyer for ${title}`}>
                    <Image src={flyer} alt={`${title} event flyer`} width={900} height={1200} sizes="(max-width: 767px) 100vw, 560px" className={styles.flyerImage} />
                </a>
                <figcaption><strong>Event flyer</strong><a href={flyer} target="_blank" rel="noopener noreferrer">View full size ↗</a></figcaption>
            </figure>}
            {videos.length > 0 && <div className={styles.videos}>
                {displayedVideos.map((video, index) => <article key={video.id || index}>
                    <p className={styles.purpose}>{video.purpose || 'Event video'}</p><h3>{video.title || title}</h3>
                    <VideoEmbed youtubeUrl={video.youtubeUrl} videoUrl={video.videoUrl} title={video.title || title} />
                </article>)}
                {compact && videos.length > 1 && <Link href={`/content/event/${event.id}`}>View all {videos.length} event videos →</Link>}
            </div>}
        </div>
    </section>;
}
