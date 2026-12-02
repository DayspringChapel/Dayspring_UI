'use client';
import { useState } from 'react';
import { groupCommentsByMonth } from '@/lib/commentMonths';
import styles from './CommentMonthGroups.module.css';

function MonthGroup({ group, initialOpen, renderComment, list, listClassName }) {
    const [open, setOpen] = useState(initialOpen);
    const Content = list ? 'ul' : 'div';
    return <details className={styles.month} open={open} onToggle={event => setOpen(event.currentTarget.open)}>
        <summary className={styles.heading}>
            <span className={styles.title}>{group.label}</span>
            <span className={styles.count}>{group.comments.length} {group.comments.length === 1 ? 'comment' : 'comments'}</span>
        </summary>
        <Content className={`${styles.content} ${listClassName || ''}`}>{group.comments.map(renderComment)}</Content>
    </details>;
}

export default function CommentMonthGroups({ comments, renderComment, list = false, listClassName }) {
    return <section aria-label="Comments by month" className={styles.groups}>
        {groupCommentsByMonth(comments).map((group, index) => <MonthGroup key={group.key} group={group} initialOpen={index === 0} renderComment={renderComment} list={list} listClassName={listClassName} />)}
    </section>;
}
