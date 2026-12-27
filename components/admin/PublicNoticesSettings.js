'use client';
import { useEffect, useState } from 'react';
import apiClient from '@/lib/apiClient';
import AdminConfirm, { useConfirm } from './AdminConfirm';
import EventAnnouncementBanner from '@/components/layout/EventAnnouncementBanner';
import styles from './PublicNoticesSettings.module.css';
const local=value=>{if(!value)return '';const date=new Date(value);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const iso=value=>value?new Date(value).toISOString():null;
export default function PublicNoticesSettings(){
 const [config,setConfig]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(''),[revision,setRevision]=useState(0);
 const {dialog,confirm,closeDialog}=useConfirm();
 useEffect(()=>{let active=true;apiClient.request('/api/v1/site-settings/notices/manage').then(value=>{if(active){setConfig(value);setError('');}}).catch(error=>{if(active)setError(error.message||'Banner settings could not load.');});return()=>{active=false;};},[revision]);
 function changeChristmas(key,value){setSaved('');setConfig(current=>({...current,christmas:{...current.christmas,[key]:value}}));}
 function change(id,key,value){setSaved('');setConfig(current=>({...current,messages:current.messages.map(item=>item.id===id?{...item,[key]:value}:item)}));}
 async function save(event){event.preventDefault();setBusy(true);setError('');setSaved('');try{await apiClient.request('/api/v1/site-settings/notices',{method:'PUT',body:JSON.stringify(config)});setSaved('Christmas and banner settings saved. The public website updates within one minute.');}catch(error){setError(error.message||'Could not save banners.');}finally{setBusy(false);}}
 if(!config)return <section className={styles.panel}><h2>Website banners & greetings</h2>{error?<p role="alert">{error} <button type="button" onClick={()=>setRevision(x=>x+1)}>Retry banner settings</button></p>:<p role="status">Loading banner settings…</p>}</section>;
 return <section className={styles.panel} aria-label="Website banners and greetings"><AdminConfirm dialog={dialog} onClose={closeDialog}/><header><h2>Website banners & greetings</h2><p>Publish church information and greetings in the website’s scrolling banner. Times below use your device’s local timezone.</p></header>
 <form onSubmit={save}><fieldset disabled={busy}>
 <section className={styles.card}><h3>Christmas display</h3><label className={styles.check}><input type="checkbox" checked={config.christmas.enabled} onChange={event=>changeChristmas('enabled',event.target.checked)}/>Enable the Christmas greeting and seasonal accents</label>
 <label>Christmas greeting<input required maxLength={160} value={config.christmas.greeting} onChange={event=>changeChristmas('greeting',event.target.value)}/></label>
 <div className={styles.row}><label>Christmas starts<input type="datetime-local" required value={local(config.christmas.startsAt)} onChange={event=>changeChristmas('startsAt',iso(event.target.value))}/></label><label>Restore default appearance at<input type="datetime-local" required value={local(config.christmas.endsAt)} onChange={event=>changeChristmas('endsAt',iso(event.target.value))}/></label></div>
 <p>The Christmas display switches off automatically at its end time. You can also turn it off here at any time.</p></section>
 <div className={styles.toolbar}><h3>Banner messages ({config.messages.length}/20)</h3><button type="button" disabled={config.messages.length>=20} onClick={()=>{setSaved('');setConfig(current=>({...current,messages:[...current.messages,{id:crypto.randomUUID(),enabled:false,title:'',message:'',link:'',startsAt:null,endsAt:null}]}));}}>Add banner message</button></div>
 {config.messages.map((item,index)=><section className={styles.card} key={item.id} aria-label={`Banner message ${index+1}`}><div className={styles.toolbar}><h4>Message {index+1}</h4><button className={styles.remove} type="button" onClick={async()=>{if(await confirm({title:'Remove banner message',message:'Remove this message from the banner? The change takes effect when you save.',confirmLabel:'Remove',danger:true}))setConfig(current=>({...current,messages:current.messages.filter(message=>message.id!==item.id)}));}}>Remove message</button></div>
 <label className={styles.check}><input type="checkbox" checked={item.enabled} onChange={event=>change(item.id,'enabled',event.target.checked)}/>Publish this message</label><label>Title<input required maxLength={100} value={item.title} onChange={event=>change(item.id,'title',event.target.value)}/></label><label>Message<textarea required maxLength={300} rows={3} value={item.message} onChange={event=>change(item.id,'message',event.target.value)}/></label><label>Link (optional)<input placeholder="/events or https://…" value={item.link||''} onChange={event=>change(item.id,'link',event.target.value)}/></label>
 <div className={styles.row}><label>Start showing (optional)<input type="datetime-local" value={local(item.startsAt)} onChange={event=>change(item.id,'startsAt',iso(event.target.value))}/></label><label>Stop showing (optional)<input type="datetime-local" value={local(item.endsAt)} onChange={event=>change(item.id,'endsAt',iso(event.target.value))}/></label></div></section>)}
 {config.messages.some(item=>item.title&&item.message)&&<div className={styles.preview}><p>Message preview (including drafts)</p><EventAnnouncementBanner notices={config.messages.filter(item=>item.title&&item.message)}/></div>}
 {error&&<p role="alert" className={styles.error}>{error}</p>}{saved&&<p role="status" className={styles.success}>{saved}</p>}
 <button type="submit">{busy?'Saving…':'Save banners & greetings'}</button></fieldset></form></section>;
}
