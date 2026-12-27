'use client';

import { createContext, useCallback, useContext, useMemo, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';

const PlayersContext = createContext(null);
export const usePersistentPlayers = () => useContext(PlayersContext);

// Stable portals keep React ownership in the root layout. When a source page
// unmounts, only its anchor disappears; a selected mini player's portal survives.
export default function PersistentPlayers({ children }) {
    const entries = useRef(new Map()), retainedHost = useRef(null);
    const [snapshot, setSnapshot] = useState([]);
    const redraw = useCallback(() => setSnapshot([...entries.current.values()]), []);
    const router = useRouter();
    const move = useCallback((entry, target) => {
        if (!target || entry.host.parentNode === target) return;
        // State-preserving DOM moves retain iframe playback in supporting browsers.
        if (target.moveBefore && entry.host.isConnected && target.isConnected) {
            try { target.moveBefore(entry.host, null); return; } catch { /* Older DOM implementations use appendChild. */ }
        }
        const videos = [...entry.host.querySelectorAll('video')].map(video => ({video, paused:video.paused, time:video.currentTime}));
        target.appendChild(entry.host);
        videos.forEach(({video, paused, time}) => { if (Number.isFinite(time)) video.currentTime = time; if (!paused) video.play().catch(() => {}); });
    }, []);
    const api = useMemo(() => ({
        attach(id, anchor, Component, props, key) {
            let entry = [...entries.current.values()].find(value => value.retained && value.key === key);
            if (!entry) {
                const host = document.createElement('div'); host.style.width = '100%';
                entry = { id, host, Component, props, key, retained:false, source:location.pathname + location.search, returnRequest:0 };
                entries.current.set(id, entry);
            }
            entry.anchor = anchor;
            if (!entry.retained) move(entry, anchor);
            if (entry.returnPending) { entry.returnPending = false; entry.returnRequest++; }
            redraw(); return entry;
        },
        update(entry, props) {
            if (!entry || !entries.current.has(entry.id) || entry.retained) return;
            entry.props = props; redraw();
        },
        detach(entry, anchor) {
            if (!entry || entry.anchor !== anchor) return;
            entry.anchor = null;
            if (entry.retained) move(entry, retainedHost.current);
            else { entries.current.delete(entry.id); redraw(); }
        },
        mode(entry, floating) {
            entry.retained = floating;
            if (!floating) {
                if (entry.anchor?.isConnected) move(entry, entry.anchor);
                else entries.current.delete(entry.id);
                redraw();
            }
        },
        back(entry) {
            if (entry.anchor?.isConnected) return true;
            entry.returnPending = true;
            router.push(entry.source);
            return false;
        },
    }), [move, router, redraw]);
    return <PlayersContext.Provider value={api}>{children}<div ref={retainedHost} data-persistent-players="true" />{snapshot.map(entry => createPortal(<entry.Component {...entry.props} onFloatingChange={floating => api.mode(entry, floating)} onReturnToSource={() => api.back(entry)} returnRequest={entry.returnRequest} />, entry.host, entry.id))}</PlayersContext.Provider>;
}
