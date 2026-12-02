'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import MobileNav from './MobileNav';
import HamburgerButton from './HamburgerButton';
import { useUpcomingEvents } from '@/lib/useUpcomingEvent';
import EventAnnouncementBanner from './EventAnnouncementBanner';

export default function Navigation() {
    const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
    const light = usePathname() === '/live';
    const upcomingEvents = useUpcomingEvents();
    const upcomingEvent = upcomingEvents[0] || null;

    const openMobileNav = () => setIsMobileNavOpen(true);
    const closeMobileNav = () => setIsMobileNavOpen(false);

    return (
        <>
            <div className="relative">
                <Navbar upcomingEvent={upcomingEvent} />
                <div className="absolute top-2 right-4 md:hidden">
                    <HamburgerButton light={light} expanded={isMobileNavOpen} onClick={isMobileNavOpen ? closeMobileNav : openMobileNav} />
                </div>
            </div>
            <EventAnnouncementBanner events={upcomingEvents} />
            <MobileNav isOpen={isMobileNavOpen} onClose={closeMobileNav} upcomingEvent={upcomingEvent} />
        </>
    );
}
