import { notFound } from 'next/navigation';
import Link from 'next/link';
import { fetchEventByIdServer } from '@/lib/serverApi';
import { HeroCountdown } from '@/components/CountdownTimer';
import NewsletterSection from '@/components/sections/NewsletterSection';
import EventFeature from '@/components/sections/EventFeature';
import EventMediaDisplay from '@/components/sections/EventMediaDisplay';

export async function generateMetadata({ params }) {
    const { id } = await params;
    const event = await fetchEventByIdServer(id);
    if (!event) return { title: 'Event Not Found | DaySpring Chapel' };
    return {
        title: `${event.heading || 'Event'} | DaySpring Chapel`,
        description: event.description || 'Join us for this event at DaySpring Chapel.',
        openGraph: {
            images: event.eventImage ? [event.eventImage] : [],
        },
    };
}

export default async function EventDetailPage({ params }) {
    const { id } = await params;
    const event = await fetchEventByIdServer(id);
    if (!event) notFound();

    const dateStr = event.eventDate;
    const isUpcoming = dateStr && new Date(dateStr) > new Date();

    return (
        <main>
            <EventFeature event={event} detail />

            {/* ── Body ──────────────────────────────────────────────── */}
            <section className="py-14 bg-white">
                <div className="max-w-3xl mx-auto px-6 md:px-8">

                    {isUpcoming && (
                        <div className="mb-12 p-8 rounded-2xl" style={{ background: '#162b43', border: '1px solid #29465f' }}>
                            <p style={{ color: '#ffe5b9', fontSize: '0.72rem', fontWeight: 700,
                                textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '0.75rem' }}>
                                Starts In
                            </p>
                            <HeroCountdown targetDate={dateStr} />
                        </div>
                    )}

                    {event.description && (
                        <div className="mb-10">
                            <h2 className="text-3xl font-bold text-gray-900 tracking-tight mb-5" style={{ fontFamily: "Georgia, serif" }}>
                                About This Event
                            </h2>
                            <p className="text-gray-700 leading-relaxed text-lg whitespace-pre-line">
                                {event.description}
                            </p>
                        </div>
                    )}

                    <Link href="/events"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                            color: '#f58634', fontWeight: 700, fontSize: '0.9rem' }}>
                        ← Back to All Events
                    </Link>
                </div>
            </section>

            <EventMediaDisplay event={event} showFlyer={false} />
            <NewsletterSection />


        </main>
    );
}
