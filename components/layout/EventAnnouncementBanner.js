'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { eventStart } from '@/lib/upcomingEvents';
import styles from './EventAnnouncementBanner.module.css';

const dateFormatter = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });
const timeFormatter = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' });

export default function EventAnnouncementBanner({ events = [] }) {
    const [paused, setPaused] = useState(false);
    const [metrics, setMetrics] = useState({ width: 0, distance: 0, seconds: 30, copies: 2 });
    const viewport = useRef(null), group = useRef(null);
    const hasEvents = events.length > 0;
    useEffect(() => {
        if (!hasEvents) return;
        const measure = () => {
            const width = viewport.current?.clientWidth || 0;
            const distance = group.current?.scrollWidth || width;
            const seconds = Math.max(18, Math.round(distance / 40));
            const copies = Math.max(2, Math.min(50, Math.ceil(width / Math.max(distance, 1)) + 1));
            setMetrics(previous => previous.width === width && previous.distance === distance ? previous : { width, distance, seconds, copies });
        };
        const observer = new ResizeObserver(measure);
        observer.observe(viewport.current); observer.observe(group.current); measure();
        return () => observer.disconnect();
    }, [hasEvents]);
    if (!hasEvents) return null;
    function eventItems(copy) {
        return events.map(event => {
            const date = new Date(eventStart(event));
            const title = event.heading || event.title || 'Upcoming event';
            return <Link key={event.id || `${title}:${date.toISOString()}`} href={event.id ? `/content/event/${event.id}` : '/events'} prefetch={false}
                tabIndex={copy ? -1 : undefined} className={styles.item} title={`${title} · ${dateFormatter.format(date)} · ${timeFormatter.format(date).toUpperCase()} WAT`}>
                <span className={styles.info}><strong>{title}</strong>{event.description && <span>{event.description.replace(/\s+/g, ' ').trim()}</span>}</span>
                <time dateTime={date.toISOString()}>{dateFormatter.format(date)}<span>{timeFormatter.format(date).toUpperCase()} WAT</span></time>
            </Link>;
        });
    }
    return <section className={styles.banner} aria-label="Upcoming events" data-paused={paused}
        style={{ '--event-distance': `${metrics.distance}px`, '--event-duration': `${metrics.seconds}s` }}>
        <div className={styles.label}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h3M8 18h6"/></svg><span>Coming up</span></div>
        <div ref={viewport} className={styles.viewport} onPointerDown={event => { if (event.pointerType === 'touch' && !event.target.closest('a')) setPaused(value => !value); }}>
            <div className={styles.track}>
                <div ref={group} className={styles.group}>{eventItems(false)}</div>
                {Array.from({ length: metrics.copies - 1 }, (_, index) => <div key={index} className={`${styles.group} ${styles.copy}`} aria-hidden="true">{eventItems(true)}</div>)}
            </div>
        </div>
        <button type="button" className={styles.pause} aria-label={paused ? 'Resume event announcements' : 'Pause event announcements'}
            aria-pressed={paused} onClick={() => setPaused(value => !value)} title={paused ? 'Resume announcements' : 'Pause announcements'}>
            <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
        </button>
    </section>;
}
