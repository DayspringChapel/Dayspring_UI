import {SEASON_THEMES} from '@/lib/siteNotices';
import styles from './SeasonalGreeting.module.css';
export default function SeasonalGreeting({season}) {
    if(!season?.showGreeting||!season.greeting)return null;
    const label=SEASON_THEMES.find(theme=>theme.id===season.theme)?.label||'Seasonal';
    return <div className={styles.greeting} data-season-greeting={season.theme} role="status" aria-label="Seasonal greeting"><span className={styles.star} aria-hidden="true">✦</span><span><strong>{label} at Dayspring</strong><span className={styles.divider} aria-hidden="true"> · </span><span>{season.greeting}</span></span><span className={styles.star} aria-hidden="true">✦</span></div>;
}
