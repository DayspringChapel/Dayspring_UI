'use client';
import { usePathname } from 'next/navigation';
import Navigation from './Navigation';
import Footer from './Footer';
import ChatWidget from '@/components/ChatWidget';
import WhatsAppButton from '@/components/WhatsAppButton';
import useSiteNotices from '@/lib/useSiteNotices';
import {SeasonalContext} from './SeasonalContext';
import styles from './SeasonalChrome.module.css';
import {SEASON_COLOURS} from '@/lib/siteNotices';

export default function AppChrome({ children }) {
    const pathname = usePathname();
    if (pathname?.startsWith('/admin')) return children;
    if (/^\/forms\/[^/]+\/?$/.test(pathname || '') || pathname?.startsWith('/certificates/')) return <main>{children}</main>;
    return <PublicChrome>{children}</PublicChrome>;
}
function PublicChrome({children}) {
    const notices=useSiteNotices();
    const palette=SEASON_COLOURS[notices.season?.theme];
    return <SeasonalContext.Provider value={notices}><div className={`public-site ${styles.chrome}`} data-season={notices.season?.pageAccents?notices.season.theme:undefined} style={palette?{'--season-accent':palette.accent,'--season-nav':palette.navigation,'--season-ink':palette.ink,'--season-footer':palette.footer}:undefined}><Navigation /><main>{children}</main><Footer /><WhatsAppButton /><ChatWidget /></div></SeasonalContext.Provider>;
}
