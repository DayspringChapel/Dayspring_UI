'use client';

import { useMemo } from 'react';
import { useEvents } from '@/context/EventContext';
import PageHero from './PageHero';
import EventMediaDisplay from './EventMediaDisplay';
import EventFeature from './EventFeature';

export default function EventsSlideshowHero() {
    const { events, loading } = useEvents();
    const featured = useMemo(() => {
        if (!events || events.length === 0) return null;
        const now = new Date();
        const upcoming = events
            .filter((e) => {
                const d = new Date(e.eventDate || e.datetime || e.date || 0);
                return d >= now;
            })
            .sort((a, b) =>
                new Date(a.eventDate || a.datetime || 0) -
                new Date(b.eventDate || b.datetime || 0)
            );
        return upcoming[0] || events[0];
    }, [events]);

    if (loading || !featured) {
        return (
            <PageHero
                title="EVENTS"
                subtitle="Join us for these life-changing events and encounters."
                bgImage="/about-cover.png"
            />
        );
    }

    return <>
        <EventFeature event={featured} />
        <EventMediaDisplay event={featured} compact showFlyer={false} />
    </>;
}
