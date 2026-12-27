'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { eventStart } from '@/lib/upcomingEvents';
import styles from './EventAnnouncementBanner.module.css';

const dateFormatter = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });
const timeFormatter = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' });
const eventKey = event => String(event.id || `${event.heading || event.title}:${eventStart(event)}`);

export default function EventAnnouncementBanner({ events: upcoming = [], notices = [] }) {
    const events = [...upcoming, ...notices.map(item => ({ ...item, id: `notice:${item.id}`, heading: item.title, description: item.message, notice: true }))];
    const [paused, setPaused] = useState(false);
    const [position, setPosition] = useState({ id: null, lap: 0 });
    const [metrics, setMetrics] = useState({ viewport: 0, text: 0, seconds: 20 });
    const viewport = useRef(null), track = useRef(null);
    const found = events.findIndex(event => eventKey(event) === position.id);
    const index = found < 0 ? 0 : found;
    const event = events[index];
    const currentKey = event ? `${eventKey(event)}:${position.lap}` : '';

    useEffect(() => {
        if (!currentKey) return;
        const windowElement = viewport.current, textElement = track.current;
        windowElement.scrollLeft = 0;
        const measure = () => {
            const width = windowElement.clientWidth, text = textElement.scrollWidth;
            const seconds = Math.max(12, (width + text + 48) / 50);
            setMetrics(previous => previous.viewport === width && previous.text === text ? previous : { viewport: width, text, seconds });
        };
        const observer = new ResizeObserver(measure);
        observer.observe(windowElement); observer.observe(textElement); measure();
        return () => observer.disconnect();
    }, [currentKey]);

    if (!event) return null;
    const date = event.notice ? null : new Date(eventStart(event));
    const href = event.notice ? event.link : event.id ? `/content/event/${event.id}` : '/events';
    const title = event.heading || event.title || 'Upcoming event';
    const description = Array.from((event.description || '').replace(/\s+/g, ' ').trim());
    const summary = description.slice(0, event.notice ? 300 : 160).join('') + (description.length > (event.notice ? 300 : 160) ? '…' : '');
    function advance() {
        const next = events[(index + 1) % events.length];
        setPosition(previous => ({ id: eventKey(next), lap: previous.lap + 1 }));
    }

    return <section className={styles.banner} aria-label={notices.length ? (upcoming.length ? 'Upcoming events and announcements' : 'Church announcements') : 'Upcoming events'} data-paused={paused}
        style={{ '--event-entry': `${metrics.viewport + 24}px`, '--event-duration': `${metrics.seconds}s` }}>
        <span className="sr-only">Event {index + 1} of {events.length}</span>
        <div ref={viewport} className={styles.viewport} onPointerDown={pointer => { if (pointer.pointerType === 'touch' && !pointer.target.closest('a')) setPaused(value => !value); }}>
            <div key={currentKey} ref={track} className={styles.track} data-ready={metrics.viewport > 0}
                onAnimationEnd={animation => { if (animation.target === animation.currentTarget) advance(); }}>
                {href ? <Link href={href} prefetch={false} className={styles.item}>
                    <strong>{title}</strong>{summary && <span> — {summary}</span>}
                    {date && <><span> · </span><time dateTime={date.toISOString()}>{dateFormatter.format(date)} · {timeFormatter.format(date).toUpperCase()} WAT</time></>}
                    <span>{event.notice ? ' · Learn more →' : ' · View event →'}</span>
                </Link> : <span className={styles.item}><strong>{title}</strong>{summary && <span> — {summary}</span>}</span>}
            </div>
        </div>
        <button type="button" className={`${styles.control} ${styles.pause}`} aria-label={paused ? 'Resume event announcements' : 'Pause event announcements'}
            aria-pressed={paused} onClick={() => setPaused(value => !value)} title={paused ? 'Resume announcements' : 'Pause announcements'}>
            <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
        </button>
        {events.length > 1 && <button type="button" className={`${styles.control} ${styles.next}`} aria-label="Next event announcement" onClick={advance} title="Next event"><span aria-hidden="true">›</span></button>}
    </section>;
}
