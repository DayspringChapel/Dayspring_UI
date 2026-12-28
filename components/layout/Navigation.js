'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import MobileNav from './MobileNav';
import HamburgerButton from './HamburgerButton';
import { useUpcomingEvents } from '@/lib/useUpcomingEvent';
import EventAnnouncementBanner from './EventAnnouncementBanner';
import LiveJumpNotice from './LiveJumpNotice';
import SeasonalGreeting from './SeasonalGreeting';
import {useSeasonalAppearance} from './SeasonalContext';

export default function Navigation() {
    const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
    const light = usePathname() === '/live';
    const upcomingEvents = useUpcomingEvents();
    const notices = useSeasonalAppearance();
    const upcomingEvent = upcomingEvents[0] || null;

    const openMobileNav = () => setIsMobileNavOpen(true);
    const closeMobileNav = () => setIsMobileNavOpen(false);

    return (
        <header className="sticky top-0 z-50">
            <div className="relative">
                <Navbar upcomingEvent={upcomingEvent} />
                <div className="absolute top-2 right-4 md:hidden">
                    <HamburgerButton light={light} expanded={isMobileNavOpen} onClick={isMobileNavOpen ? closeMobileNav : openMobileNav} />
                </div>
            </div>
            <SeasonalGreeting season={notices.season} />
            <EventAnnouncementBanner events={notices.includeUpcomingEvents?upcomingEvents:[]} notices={notices.messages} />
            <LiveJumpNotice />
            <MobileNav isOpen={isMobileNavOpen} onClose={closeMobileNav} upcomingEvent={upcomingEvent} />
        </header>
    );
}
