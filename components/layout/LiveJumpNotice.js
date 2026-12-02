'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import useLiveStatus from '@/lib/useLiveStatus';
import styles from './LiveJumpNotice.module.css';

export default function LiveJumpNotice() {
    const pathname = usePathname();
    const [hasRecording, setHasRecording] = useState(false);
    const live = useLiveStatus(hasRecording);
    useEffect(() => {
        const main = document.querySelector('main');
        if (!main) return;
        let frame;
        const check = () => {
            // The live player itself must not advertise a jump to the page already being watched.
            if (pathname === '/live' && !main.querySelector('[data-recording="true"]')) {
                setHasRecording(false); return;
            }
            const embedded = [...main.querySelectorAll('iframe')].some(element => {
                try {
                    const url = new URL(element.src);
                    const youtube = ['www.youtube.com', 'www.youtube-nocookie.com', 'youtube.com', 'youtube-nocookie.com'].includes(url.hostname);
                    const box = element.getBoundingClientRect();
                    return youtube && url.pathname.startsWith('/embed/') && url.searchParams.get('controls') !== '0' && box.width > 1 && box.height > 1;
                } catch { return false; }
            });
            const uploaded = [...main.querySelectorAll('video[controls]')].some(element => {
                const box = element.getBoundingClientRect(); return box.width > 1 && box.height > 1;
            });
            setHasRecording(embedded || uploaded);
        };
        const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(check); };
        const observer = new MutationObserver(schedule);
        observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'controls', 'data-recording'] });
        document.addEventListener('play', schedule, true); window.addEventListener('popstate', schedule);
        check();
        return () => { observer.disconnect(); cancelAnimationFrame(frame); document.removeEventListener('play', schedule, true); window.removeEventListener('popstate', schedule); };
    }, [pathname]);

    if (!hasRecording || !live) return null;
    return <aside className={styles.notice} aria-label="Live service available">
        <span><span className={styles.dot} aria-hidden="true"/><strong>We’re live now</strong><span className={styles.message}> — join the current service.</span></span>
        {/* A normal website navigation resets any recording selection and stops its player. */}
        <a className={styles.button} href="/live">Watch live now <span aria-hidden="true">→</span></a>
    </aside>;
}
