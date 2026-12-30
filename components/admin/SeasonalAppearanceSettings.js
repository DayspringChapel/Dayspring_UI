'use client';
import {useState} from 'react';
import apiClient from '@/lib/apiClient';
import {SEASON_THEMES,SEASON_COLOURS} from '@/lib/siteNotices';
import SeasonalLogo from '@/components/layout/SeasonalLogo';
import {SeasonalContext} from '@/components/layout/SeasonalContext';
import styles from './PublicNoticesSettings.module.css';
const local=value=>{if(!value)return '';const date=new Date(value);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);};
export default function SeasonalAppearanceSettings({config,onSaved}) {
 const [season,setSeason]=useState(config.season),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState('');
 function change(key,value){setSaved('');setSeason(current=>({...current,[key]:value}));}
 function choose(theme){setSaved('');setSeason(current=>({...current,theme,enabled:theme!=='none',showGreeting:false,greeting:'',startsAt:new Date().toISOString(),endsAt:new Date(Date.now()+7*86400000).toISOString()}));}
 async function save(event){event.preventDefault();setBusy(true);setError('');setSaved('');try{const value=await apiClient.request('/api/v1/site-settings/notices/season',{method:'PUT',body:JSON.stringify({...season,showGreeting:false,greeting:''})});onSaved(value);setSaved('Seasonal appearance saved. The website updates within one minute.');}catch(error){setError(error.message||'Could not save the theme.');}finally{setBusy(false);}}
 const previewSeason=season.enabled&&season.theme!=='none'?season:null,palette=SEASON_COLOURS[previewSeason?.theme];
 return <section className={styles.panel} aria-label="Seasonal appearance"><header><h2>Seasonal appearance</h2><p>Choose seasonal logo decorations and website colours. Banner messages are managed separately in Banner service.</p></header>
 <form onSubmit={save}><fieldset disabled={busy}><section className={styles.card}>
 <label>Season<select aria-label="Season" value={season.theme} onChange={event=>choose(event.target.value)}>{SEASON_THEMES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
 <label className={styles.check}><input type="checkbox" disabled={season.theme==='none'} checked={season.enabled&&season.theme!=='none'} onChange={event=>change('enabled',event.target.checked)}/>Enable seasonal appearance</label>
 <label className={styles.check}><input type="checkbox" checked={season.decorateLogo} onChange={event=>change('decorateLogo',event.target.checked)}/>Decorate the website logo</label>
 <label className={styles.check}><input type="checkbox" checked={season.pageAccents} onChange={event=>change('pageAccents',event.target.checked)}/>Use seasonal website colours</label>
 <div className={styles.row}><label>Season starts<input type="datetime-local" required={season.enabled} value={local(season.startsAt)} onChange={event=>change('startsAt',event.target.value?new Date(event.target.value).toISOString():null)}/></label><label>Restore default appearance at<input type="datetime-local" required={season.enabled} value={local(season.endsAt)} onChange={event=>change('endsAt',event.target.value?new Date(event.target.value).toISOString():null)}/></label></div><p>Times use your device’s local timezone. The normal logo and colours return at the end time, or when you select Default appearance.</p></section>
 <section className={styles.preview} aria-label="Seasonal appearance preview"><p>Appearance preview</p><SeasonalContext.Provider value={{season:previewSeason,messages:[],includeUpcomingEvents:true}}><div className={styles.logoPreview} style={palette&&season.pageAccents?{background:palette.navigation,color:palette.ink}:undefined}><SeasonalLogo width={160} height={86}/><span>{SEASON_THEMES.find(item=>item.id===season.theme)?.label}</span></div></SeasonalContext.Provider>{palette&&season.pageAccents&&<div className={styles.palette}>{[['Navigation',palette.navigation],['Accent',palette.accent],['Footer',palette.footer]].map(([label,colour])=><span key={label}><i style={{background:colour}} aria-hidden="true"/>{label}</span>)}</div>}</section>
 {error&&<p role="alert" className={styles.error}>{error}</p>}{saved&&<p role="status" className={styles.success}>{saved}</p>}<button type="submit">{busy?'Saving…':'Save seasonal appearance'}</button></fieldset></form></section>;
}
