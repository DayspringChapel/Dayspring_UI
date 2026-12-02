'use client';
import { usePathname } from 'next/navigation';
import Navigation from './Navigation';
import Footer from './Footer';
import ChatWidget from '@/components/ChatWidget';
import WhatsAppButton from '@/components/WhatsAppButton';
import LiveJumpNotice from './LiveJumpNotice';

export default function AppChrome({ children }) {
    const pathname = usePathname();
    if (pathname?.startsWith('/admin')) return children;
    if (/^\/forms\/[^/]+\/?$/.test(pathname || '') || pathname?.startsWith('/certificates/')) return <main>{children}</main>;
    return <div className="public-site"><Navigation /><LiveJumpNotice /><main>{children}</main><Footer /><WhatsAppButton /><ChatWidget /></div>;
}
