'use client';

import Link from 'next/link';
import Image from '@/components/PublicImage';
import { usePathname } from 'next/navigation';
import useLiveStatus from '@/lib/useLiveStatus';
import EventsNavLink from './EventsNavLink';

const navigation = [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'About' },
    { href: '/library', label: 'Library' },
    { href: '/donate', label: 'Giving' },
    { href: '/events', label: 'Events' },
    { href: '/live', label: 'Watch live' },
    { href: '/gallery', label: 'Gallery' },
    { href: '/appointment', label: 'Appointment' },
];

export default function Navbar({ upcomingEvent }) {
    const pathname = usePathname();
    const live = useLiveStatus();

    return (
        <nav
            className={`flex items-center justify-around text-xs ${pathname === '/live' ? 'bg-white text-gray-900 border-b border-gray-200' : 'bg-dark text-white'}`}
            aria-label="Primary navigation"
        >
            <Link href="/" className="block" aria-label="DaySpring Chapel home">
                <Image src="/logo.png" alt="DaySpring Chapel" width={92} height={50} className="h-[50px] w-[92px]" priority />
            </Link>

            <ul className="hidden items-center gap-6 md:flex">
                {navigation.map((item) => (
                    <li key={item.href}>
                        {item.href === '/events' ? <EventsNavLink event={upcomingEvent} current={pathname === '/events'} /> :
                        <Link
                            href={item.href}
                            className={`${item.href === '/live' && live ? 'watch-live-active' : ''} transition-colors hover:text-primary ${pathname === item.href ? 'text-primary' : ''}`}
                            aria-current={pathname === item.href ? 'page' : undefined}
                        >
                            {item.label}
                        </Link>}
                    </li>
                ))}
            </ul>
        </nav>
    );
}
