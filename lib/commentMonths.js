const monthFormatter = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: 'long', timeZone: 'Africa/Lagos' });
const keyFormatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'Africa/Lagos' });

export function newestCommentsFirst(comments) {
    const stamp = comment => Date.parse(comment.postedAt || '') || 0;
    return [...comments].sort((a, b) => stamp(b) - stamp(a));
}

export function groupCommentsByMonth(comments) {
    const groups = new Map();
    for (const comment of newestCommentsFirst(comments)) {
        const date = new Date(comment.postedAt || '');
        const valid = Number.isFinite(date.getTime());
        const key = valid ? keyFormatter.format(date) : 'undated';
        if (!groups.has(key)) groups.set(key, { key, label: valid ? monthFormatter.format(date) : 'Undated comments', comments: [] });
        groups.get(key).comments.push(comment);
    }
    return [...groups.values()];
}
