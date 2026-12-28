'use client';
import Image from '@/components/PublicImage';
import {useSeasonalAppearance} from './SeasonalContext';
import styles from './SeasonalLogo.module.css';
export function SeasonMark({theme,className}) {
    return <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
        {theme==='christmas'?<><path d="M6 35C9 20 15 6 28 6c10 0 15 9 12 17-4-8-10-8-13-4l8 16Z" fill="#c33143" stroke="#7e1827" strokeWidth="1.2"/><rect x="4" y="32" width="33" height="10" rx="5" fill="#fffdf4" stroke="#e0d7c9"/><circle cx="40" cy="23" r="6" fill="#fffdf4" stroke="#e0d7c9"/></>:theme==='new-year'?<><path d="m24 3 4 13 13 4-13 4-4 13-4-13-13-4 13-4Z" fill="#e7bc55" stroke="#9d7026"/><path d="M39 3v8M35 7h8M7 32v10M2 37h10" stroke="#f2d786" strokeWidth="3" strokeLinecap="round"/><circle cx="39" cy="37" r="3" fill="#e7bc55"/></>:theme==='easter'?<><circle cx="25" cy="22" r="17" fill="#f8e8b0"/><path d="M25 8v29M14 18h22" stroke="#82509d" strokeWidth="6" strokeLinecap="round"/><path d="M9 39q9-8 19 0M31 39q5-6 12-5" stroke="#648959" strokeWidth="3" fill="none"/><circle cx="9" cy="37" r="4" fill="#d7b5ea"/></>:null}
    </svg>;
}
export default function SeasonalLogo({width=92,height=50,className='',priority=false}) {
    const {season}=useSeasonalAppearance();
    return <span className={styles.logo} style={{width,height}} data-season-logo={season?.decorateLogo?season.theme:undefined}><Image src="/logo.png" alt="DaySpring Chapel" width={width} height={height} className={className} priority={priority}/>{season?.decorateLogo&&<SeasonMark theme={season.theme} className={styles.mark}/>}</span>;
}
