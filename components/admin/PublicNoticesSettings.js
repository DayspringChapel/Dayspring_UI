'use client';
import {useEffect,useState} from 'react';
import apiClient from '@/lib/apiClient';
import {normalizeSiteNotices} from '@/lib/siteNotices';
import BannerManager from './BannerManager';
import SeasonalAppearanceSettings from './SeasonalAppearanceSettings';
import styles from './PublicNoticesSettings.module.css';
export default function PublicNoticesSettings({mode='banner'}) {
 const [config,setConfig]=useState(null),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{let active=true;apiClient.request('/api/v1/site-settings/notices/manage').then(value=>{if(active){setConfig(normalizeSiteNotices(value));setError('');}}).catch(error=>{if(active)setError(error.message||'Settings could not load.');});return()=>{active=false;};},[revision]);
 if(!config)return <section className={styles.panel}><h2>{mode==='season'?'Seasonal appearance':'Banner service'}</h2>{error?<p role="alert">{error} <button type="button" onClick={()=>setRevision(x=>x+1)}>Retry settings</button></p>:<p role="status">Loading settings…</p>}</section>;
 const update=value=>setConfig(normalizeSiteNotices(value));
 return mode==='season'?<SeasonalAppearanceSettings config={config} onSaved={update}/>:<BannerManager config={config} onSaved={update}/>;
}
