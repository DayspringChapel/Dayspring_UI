'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from '@/components/PublicImage';
import Link from 'next/link';
import VideoEmbed from '@/components/VideoEmbed';
import { eventDateLabels, eventVideos } from '@/lib/eventPresentation';
import { extractYouTubeId } from '@/lib/youtube';
import { videoPoster } from '@/lib/mediaDelivery';
import styles from './EventFeature.module.css';

function FactIcon({ type }) {
    return <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {type === 'date' ? <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2" /></> : type === 'time' ? <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> : <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>}
    </svg>;
}

export default function EventFeature({ event, detail = false }) {
    const title = event.heading || event.title || 'Event';
    const labels = eventDateLabels(event);
    const videos = eventVideos(event), video = videos[0];
    const youtubeId = extractYouTubeId(video?.youtubeUrl);
    const background = event.eventImage || videoPoster(video?.videoUrl, 1600) || (youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg` : '/about-cover.png');
    const [isUpcoming, setIsUpcoming] = useState(false);
    useEffect(() => {
        let active = true;
        const update = () => { if (active) setIsUpcoming(Boolean(labels.value && Date.parse(labels.value) > Date.now())); };
        Promise.resolve().then(update);
        const timer = setInterval(update, 60000);
        return () => { active = false; clearInterval(timer); };
    }, [labels.value]);
    const [opened, setOpened] = useState(null);
    const dialog = useRef(null), trigger = useRef(null), modalId = useId(), headingId = useId();
    const open = opened !== null;
    useEffect(() => {
        if (!open) return;
        const element = dialog.current, opener = trigger.current, previousOverflow = document.body.style.overflow;
        element.showModal(); document.body.style.overflow = 'hidden';
        return () => { element.close(); document.body.style.overflow = previousOverflow; opener?.focus(); };
    }, [open]);
    function show(kind, event) { trigger.current = event.currentTarget; setOpened(kind); }
    return <section className={styles.section} aria-label={`Featured event: ${title}`}>
        <div className={styles.frame}>
            <div className={styles.hero}>
                <Image src={background} alt={event.eventImage ? `${title} flyer background` : ''} fill priority sizes="(max-width: 1200px) 100vw, 1200px" className={styles.background} />
                <div className={styles.shade} />
                <div className={styles.content}>
                    {detail && <Link className={styles.back} href="/events">← All events</Link>}
                    <p className={styles.eyebrow}>{isUpcoming ? 'Upcoming event' : 'Featured event'}</p>
                    <h1>{title}</h1>
                    <div className={styles.actions}>
                        {event.eventImage && <button type="button" className={styles.primary} aria-haspopup="dialog" aria-controls={modalId} onClick={event => show('flyer', event)}>View flyer</button>}
                        {video && <button type="button" className={styles.secondary} aria-haspopup="dialog" aria-controls={modalId} onClick={event => show('video', event)}>▶ Watch {video.purpose?.toLowerCase() === 'trailer' ? 'trailer' : 'video'}</button>}
                        {!detail && <Link className={styles.detailsLink} href={`/content/event/${event.id}`}>View full details →</Link>}
                    </div>
                </div>
            </div>
            <dl className={styles.facts} aria-label="Event date, time and venue">
                <div><FactIcon type="date" /><div><dt>Date</dt><dd>{labels.value ? <time dateTime={labels.value}>{labels.date}</time> : labels.date}</dd></div></div>
                <div><FactIcon type="time" /><div><dt>Time</dt><dd>{labels.time}</dd></div></div>
                <div><FactIcon type="venue" /><div><dt>Venue</dt><dd>{event.location || 'Venue to be announced'}</dd></div></div>
            </dl>
        </div>
        <dialog id={modalId} ref={dialog} className={`${styles.dialog} ${opened === 'flyer' ? styles.flyerDialog : ''}`} aria-labelledby={headingId} onCancel={() => setOpened(null)} onClick={event => { if (event.target === event.currentTarget) setOpened(null); }}>
            {opened && <><header className={styles.modalHeader}><h2 id={headingId}>{opened === 'flyer' ? `${title} — event flyer` : video.title || title}</h2><button type="button" autoFocus aria-label="Close event media" onClick={() => setOpened(null)}>×</button></header>
                {opened === 'flyer' ? <><Image src={event.eventImage} alt={`${title} event flyer`} width={1200} height={1600} sizes="(max-width: 767px) 94vw, 900px" className={styles.fullFlyer} /><a className={styles.original} href={event.eventImage} target="_blank" rel="noopener noreferrer">Open full-size flyer ↗</a></> : <VideoEmbed youtubeUrl={video.youtubeUrl} videoUrl={video.videoUrl} title={video.title || title} startPlaying />}
            </>}
        </dialog>
    </section>;
}
