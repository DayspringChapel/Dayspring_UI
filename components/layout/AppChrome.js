'use client';
import { usePathname } from 'next/navigation';
import Navigation from './Navigation';
import Footer from './Footer';
import ChatWidget from '@/components/ChatWidget';
import WhatsAppButton from '@/components/WhatsAppButton';
import useSiteNotices from '@/lib/useSiteNotices';
import {SeasonalContext} from './SeasonalContext';
import styles from './SeasonalChrome.module.css';

export default function AppChrome({ children }) {
    const pathname = usePathname();
    if (pathname?.startsWith('/admin')) return children;
    if (/^\/forms\/[^/]+\/?$/.test(pathname || '') || pathname?.startsWith('/certificates/')) return <main>{children}</main>;
    return <PublicChrome>{children}</PublicChrome>;
}
function PublicChrome({children}) {
    const notices=useSiteNotices();
    return <SeasonalContext.Provider value={notices}><div className={`public-site ${styles.chrome}`} data-season={notices.season?.pageAccents?notices.season.theme:undefined}><Navigation /><main>{children}</main><Footer /><WhatsAppButton /><ChatWidget /></div></SeasonalContext.Provider>;
}
