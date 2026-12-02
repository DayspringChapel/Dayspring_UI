'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import apiClient from '@/lib/apiClient';
import styles from './comments.module.css';
import PublishingPage from '../publishing/page';
import management from '@/components/admin/Management.module.css';
import LoadingSpinner from '@/components/LoadingSpinner';
import AdminToast, { useToast } from '@/components/admin/AdminToast';
import AdminConfirm, { useConfirm } from '@/components/admin/AdminConfirm';
import CommentMonthGroups from '@/components/CommentMonthGroups';

const TABS = [
    { key: 'Pending', label: 'Needs review' },
    { key: 'Approved', label: 'Approved' },
    { key: 'Hidden', label: 'Hidden' },
    { key: '', label: 'All' },
];

function formatWhen(iso) {
    if (!Number.isFinite(Date.parse(iso || ''))) return 'Date unavailable';
    return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' });
}

export default function SocialCommunityPage() {
    const [tab, setTab] = useState('community');
    return <><section className={management.page} style={{ minHeight: 0, paddingBottom: 0 }}><header className={management.header}><div><p className={management.eyebrow}>CONNECTION & OUTREACH</p><h1>Social & community</h1><p>Review audience conversations and manage approved social publishing.</p></div></header><nav className={management.tabs} aria-label="Social workspace"><button aria-pressed={tab === 'community'} onClick={() => setTab('community')}>Community inbox</button><button aria-pressed={tab === 'publishing'} onClick={() => setTab('publishing')}>Social publishing</button></nav></section>{tab === 'community' ? <CommentsModerationPage /> : <PublishingPage />}</>;
}
function CommentsModerationPage() {
    const [status, setStatus] = useState('');
    const [source, setSource] = useState('');
    const [comments, setComments] = useState([]);
    const [counts, setCounts] = useState({ pending: 0, hidden: 0 });
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const requestVersion = useRef(0);
    const invalidateRequests = useCallback(() => { ++requestVersion.current; }, []);

    const { toast, notify, clearToast } = useToast();
    const { dialog, confirm, closeDialog } = useConfirm();

    const load = useCallback(async () => {
        const version = ++requestVersion.current;
        setRefreshing(true);
        try {
            const [list, summary] = await Promise.all([
                apiClient.getCommentsForModeration({ status, source }),
                apiClient.getCommentCounts(),
            ]);
            if (version !== requestVersion.current) return;
            setComments(list);
            setCounts(summary);
            setLoadError(false);
        } catch (error) {
            if (version !== requestVersion.current) return;
            console.error('Failed to load comments:', error);
            setLoadError(true);
        } finally {
            if (version === requestVersion.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [status, source]);

    useEffect(() => {
        setLoading(true);
        load();
        const refreshVisible = () => { if (document.visibilityState === 'visible') load(); };
        const timer = window.setInterval(refreshVisible, 60000);
        window.addEventListener('focus', refreshVisible);
        return () => {
            invalidateRequests();
            window.clearInterval(timer);
            window.removeEventListener('focus', refreshVisible);
        };
    }, [load, invalidateRequests]);

    async function changeStatus(comment, nextStatus, removeFromYouTube = false) {
        setBusyId(comment.id);
        try {
            const result = await apiClient.setCommentStatus(comment.id, nextStatus, removeFromYouTube);
            notify('success', result?.message || 'Comment updated.');
            await load();
        } catch (error) {
            notify('error', error.message || 'Could not update the comment.');
        } finally {
            setBusyId(null);
        }
    }

    async function hideOnYouTubeToo(comment) {
        const yes = await confirm({
            title: 'Hide and remove on YouTube',
            message: 'This hides the comment on the website and asks YouTube to remove it from the video too. Continue?',
            confirmLabel: 'Hide & remove',
            danger: true,
        });
        if (yes) changeStatus(comment, 'Hidden', true);
    }

    async function remove(comment) {
        const isYouTube = comment.source === 'YouTube';
        const yes = await confirm({
            title: isYouTube ? 'Hide comment' : 'Delete comment',
            message: isYouTube
                ? 'YouTube comments are re-imported if deleted, so this hides it instead. Continue?'
                : 'This permanently deletes the comment. Continue?',
            confirmLabel: isYouTube ? 'Hide' : 'Delete',
            danger: true,
        });
        if (!yes) return;
        setBusyId(comment.id);
        try {
            const result = await apiClient.deleteComment(comment.id);
            notify('success', result?.message || 'Done.');
            await load();
        } catch (error) {
            notify('error', error.message || 'Could not delete the comment.');
        } finally {
            setBusyId(null);
        }
    }

    if (loading && comments.length === 0) return <LoadingSpinner message="Loading comments" />;

    return (
        <div className={styles.container}>
            <AdminToast toast={toast} onClose={clearToast} />
            <AdminConfirm dialog={dialog} onClose={closeDialog} />

            <div className={styles.header}>
                <h2>Community inbox</h2>
                <p>Browse the latest 200 website and imported YouTube comments by month, newest first. Expand an older month to review its conversations, or use Needs review for comments awaiting approval.</p>
            </div>

            <p className={styles.sourceNote}>Facebook and Instagram comments are managed in <a className={styles.link} href="https://business.facebook.com/latest/inbox/all" target="_blank" rel="noopener noreferrer">Meta Business Suite</a>; they are not imported into this inbox. Connected YouTube live chat messages also appear here during the broadcast.</p>
            <div className={styles.toolbar}>
                <div className={styles.tabs} role="tablist" aria-label="Comment status">
                    {TABS.map((tab) => (
                        <button key={tab.key || 'all'} type="button" role="tab" aria-selected={status === tab.key}
                            className={`${styles.tab} ${status === tab.key ? styles.tabActive : ''}`}
                            onClick={() => setStatus(tab.key)}>
                            {tab.label}
                            {tab.key === 'Pending' && counts.pending > 0 ? ` (${counts.pending})` : ''}
                        </button>
                    ))}
                </div>
                <select className={styles.select} value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source">
                    <option value="">All sources</option>
                    <option value="Website">Website</option>
                    <option value="YouTube">YouTube</option>
                </select>
                <button type="button" className={styles.btn} disabled={refreshing} onClick={load}>{refreshing ? 'Refreshing…' : 'Refresh comments'}</button>
            </div>

            {loadError ? (
                <div className={styles.empty}>
                    <p>Could not load comments. <button type="button" className={styles.link} style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={load}>Try again</button></p>
                </div>
            ) : comments.length === 0 ? (
                <div className={styles.empty}>
                    <p>{status === 'Pending' ? 'Nothing is waiting for review.' : 'No comments found.'}</p>
                </div>
            ) : (
                <CommentMonthGroups comments={comments} listClassName={styles.list} renderComment={(c) => {
                        const busy = busyId === c.id;
                        return (
                            <article key={c.id} className={styles.card}>
                                <div className={styles.meta}>
                                    <span className={styles.author}>{c.authorName}</span>
                                    <span className={`${styles.badge} ${c.source === 'YouTube' ? styles.youtube : styles.website}`}>{c.source}</span>
                                    <span className={`${styles.badge} ${styles[c.status.toLowerCase()]}`}>{c.status}</span>
                                    <span>{formatWhen(c.postedAt)}</span>
                                    <a className={styles.link} href={`https://www.youtube.com/watch?v=${c.videoId}`} target="_blank" rel="noopener noreferrer">
                                        View video ↗
                                    </a>
                                </div>
                                <p className={styles.text}>{c.text}</p>
                                {c.moderatedBy && (
                                    <div className={styles.meta}>Last changed by {c.moderatedBy}{c.moderatedAt ? `, ${formatWhen(c.moderatedAt)}` : ''}</div>
                                )}
                                <div className={styles.actions}>
                                    {c.status !== 'Approved' && (
                                        <button type="button" className={`${styles.btn} ${styles.approve}`} disabled={busy}
                                            onClick={() => changeStatus(c, 'Approved')}>Approve</button>
                                    )}
                                    {c.status !== 'Hidden' && (
                                        <button type="button" className={styles.btn} disabled={busy}
                                            onClick={() => changeStatus(c, 'Hidden')}>Hide</button>
                                    )}
                                    {c.source === 'YouTube' && c.status !== 'Hidden' && (
                                        <button type="button" className={`${styles.btn} ${styles.danger}`} disabled={busy}
                                            onClick={() => hideOnYouTubeToo(c)}>Hide &amp; remove on YouTube</button>
                                    )}
                                    <button type="button" className={`${styles.btn} ${styles.danger}`} disabled={busy}
                                        onClick={() => remove(c)}>{c.source === 'YouTube' ? 'Remove' : 'Delete'}</button>
                                </div>
                            </article>
                        );
                    }} />
            )}
        </div>
    );
}
