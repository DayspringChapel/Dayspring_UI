'use client';
import {useEffect,useState} from 'react';
import apiClient from '@/lib/apiClient';
import {normalizeSiteNotices,SEASON_THEMES} from '@/lib/siteNotices';
import AdminConfirm,{useConfirm} from './AdminConfirm';
import EventAnnouncementBanner from '@/components/layout/EventAnnouncementBanner';
import SeasonalLogo from '@/components/layout/SeasonalLogo';
import SeasonalGreeting from '@/components/layout/SeasonalGreeting';
import {SeasonalContext} from '@/components/layout/SeasonalContext';
import styles from './PublicNoticesSettings.module.css';
const local=value=>{if(!value)return '';const date=new Date(value);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const iso=value=>value?new Date(value).toISOString():null;
export default function PublicNoticesSettings({mode='banner'}) {
 const seasonal=mode==='season';
 const title=seasonal?'Seasonal appearance':'Banner service';
 const [config,setConfig]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(''),[revision,setRevision]=useState(0);
 const {dialog,confirm,closeDialog}=useConfirm();
 useEffect(()=>{let active=true;apiClient.request('/api/v1/site-settings/notices/manage').then(value=>{if(active){setConfig(normalizeSiteNotices(value));setError('');}}).catch(error=>{if(active)setError(error.message||'Settings could not load.');});return()=>{active=false;};},[revision]);
 function changeSeason(key,value){setSaved('');setConfig(current=>({...current,season:{...current.season,[key]:value}}));}
 function chooseTheme(theme){const preset=SEASON_THEMES.find(item=>item.id===theme);setSaved('');setConfig(current=>({...current,season:{...current.season,theme,enabled:theme!=='none',showGreeting:theme==='none'?false:current.season.showGreeting,greeting:preset.greeting,startsAt:new Date().toISOString(),endsAt:new Date(Date.now()+7*86400000).toISOString()}}));}
 function change(id,key,value){setSaved('');setConfig(current=>({...current,messages:current.messages.map(item=>item.id===id?{...item,[key]:value}:item)}));}
 async function save(event){event.preventDefault();setBusy(true);setError('');setSaved('');try{const body=seasonal?config.season:{messages:config.messages,includeUpcomingEvents:config.includeUpcomingEvents};await apiClient.request(`/api/v1/site-settings/notices/${mode}`,{method:'PUT',body:JSON.stringify(body)});setSaved(`${title} saved. The public website updates within one minute.`);}catch(error){setError(error.message||'Could not save changes.');}finally{setBusy(false);}}
 if(!config)return <section className={styles.panel}><h2>{title}</h2>{error?<p role="alert">{error} <button type="button" onClick={()=>setRevision(x=>x+1)}>Retry settings</button></p>:<p role="status">Loading settings…</p>}</section>;
 const previewSeason=config.season.enabled&&config.season.theme!=='none'?config.season:null;
 return <section className={styles.panel} aria-label={title}><AdminConfirm dialog={dialog} onClose={closeDialog}/><header><h2>{title}</h2><p>{seasonal?'Choose the website’s seasonal logo decorations, page accents and optional greeting.':'Publish information and greetings, with automatic upcoming event announcements.'} Dates below use your device’s local timezone.</p></header>
 <form onSubmit={save}><fieldset disabled={busy}>
 {seasonal?<>
 <section className={styles.card}><label>Season<select aria-label="Season" value={config.season.theme} onChange={event=>chooseTheme(event.target.value)}>{SEASON_THEMES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
 <label className={styles.check}><input type="checkbox" disabled={config.season.theme==='none'} checked={config.season.enabled&&config.season.theme!=='none'} onChange={event=>changeSeason('enabled',event.target.checked)}/>Enable seasonal appearance</label>
 <label className={styles.check}><input type="checkbox" checked={config.season.decorateLogo} onChange={event=>changeSeason('decorateLogo',event.target.checked)}/>Decorate the website logo</label>
 <label className={styles.check}><input type="checkbox" checked={config.season.pageAccents} onChange={event=>changeSeason('pageAccents',event.target.checked)}/>Show matching page accents</label>
 <label className={styles.check}><input type="checkbox" checked={config.season.showGreeting} onChange={event=>changeSeason('showGreeting',event.target.checked)}/>Show a seasonal banner greeting</label>
 {config.season.showGreeting&&<label>Seasonal greeting<input required maxLength={160} value={config.season.greeting||''} onChange={event=>changeSeason('greeting',event.target.value)}/></label>}
 <div className={styles.row}><label>Season starts<input type="datetime-local" required={config.season.enabled} value={local(config.season.startsAt)} onChange={event=>changeSeason('startsAt',iso(event.target.value))}/></label><label>Restore default appearance at<input type="datetime-local" required={config.season.enabled} value={local(config.season.endsAt)} onChange={event=>changeSeason('endsAt',iso(event.target.value))}/></label></div>
 <p>Decorations and the optional greeting disappear automatically at the end time. Select Default appearance or switch off the season to restore the normal website immediately.</p></section>
 <section className={styles.preview} aria-label="Seasonal appearance preview"><p>Appearance preview (regardless of schedule)</p><SeasonalContext.Provider value={{season:previewSeason,messages:[],includeUpcomingEvents:true}}><div className={styles.logoPreview}><SeasonalLogo width={160} height={86}/><span>{SEASON_THEMES.find(item=>item.id===config.season.theme)?.label}</span></div><SeasonalGreeting season={previewSeason}/></SeasonalContext.Provider></section>
 </>:<>
 <section className={styles.card}><label className={styles.check}><input type="checkbox" checked={config.includeUpcomingEvents} onChange={event=>{setSaved('');setConfig(current=>({...current,includeUpcomingEvents:event.target.checked}));}}/>Automatically announce upcoming events</label><p>Published events happening within the next 14 days appear automatically, nearest first. Church messages follow in the same single-row banner.</p></section>
 <div className={styles.toolbar}><h3>Banner messages ({config.messages.length}/20)</h3><button type="button" disabled={config.messages.length>=20} onClick={()=>{setSaved('');setConfig(current=>({...current,messages:[...current.messages,{id:crypto.randomUUID(),enabled:false,title:'',message:'',link:'',startsAt:null,endsAt:null}]}));}}>Add banner message</button></div>
 {config.messages.map((item,index)=><section className={styles.card} key={item.id} aria-label={`Banner message ${index+1}`}><div className={styles.toolbar}><h4>Message {index+1}</h4><button className={styles.remove} type="button" onClick={async()=>{if(await confirm({title:'Remove banner message',message:'Remove this message from the banner? The change takes effect when you save.',confirmLabel:'Remove',danger:true})){setSaved('');setConfig(current=>({...current,messages:current.messages.filter(message=>message.id!==item.id)}));}}}>Remove message</button></div>
 <label className={styles.check}><input type="checkbox" checked={item.enabled} onChange={event=>change(item.id,'enabled',event.target.checked)}/>Publish this message</label><label>Title<input required maxLength={100} value={item.title} onChange={event=>change(item.id,'title',event.target.value)}/></label><label>Message<textarea required maxLength={300} rows={3} value={item.message} onChange={event=>change(item.id,'message',event.target.value)}/></label><label>Link (optional)<input placeholder="/events or https://…" value={item.link||''} onChange={event=>change(item.id,'link',event.target.value)}/></label>
 <div className={styles.row}><label>Start showing (optional)<input type="datetime-local" value={local(item.startsAt)} onChange={event=>change(item.id,'startsAt',iso(event.target.value))}/></label><label>Stop showing (optional)<input type="datetime-local" value={local(item.endsAt)} onChange={event=>change(item.id,'endsAt',iso(event.target.value))}/></label></div></section>)}
 {config.messages.some(item=>item.title&&item.message)&&<div className={styles.preview}><p>Message preview (including drafts)</p><EventAnnouncementBanner notices={config.messages.filter(item=>item.title&&item.message)}/></div>}
 </>}
 {error&&<p role="alert" className={styles.error}>{error}</p>}{saved&&<p role="status" className={styles.success}>{saved}</p>}
 <button type="submit">{busy?'Saving…':seasonal?'Save seasonal appearance':'Save banner service'}</button></fieldset></form></section>;
}
