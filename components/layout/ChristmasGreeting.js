import styles from './ChristmasGreeting.module.css';
export default function ChristmasGreeting({ greeting }) {
    if (!greeting) return null;
    return <div className={styles.greeting} role="status" aria-label="Christmas greeting"><span className={styles.star} aria-hidden="true">✦</span><span><strong>Christmas at Dayspring</strong><span className={styles.divider} aria-hidden="true"> · </span><span>{greeting}</span></span><span className={styles.star} aria-hidden="true">✦</span></div>;
}
