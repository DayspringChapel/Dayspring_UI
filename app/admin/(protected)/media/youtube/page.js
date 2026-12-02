'use client';
import {useCallback,useEffect,useState} from 'react';
import apiClient from '@/lib/apiClient';
import ui from '@/components/admin/Management.module.css';
import styles from './youtube.module.css';
function VideoRow({video,onSaved}){
 const parts=video.serviceDate?Object.fromEntries(new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Africa/Lagos'}).formatToParts(new Date(video.serviceDate)).map(x=>[x.type,x.value])):null;
 const [folder,setFolder]=useState(video.folder),[title,setTitle]=useState(video.displayTitle||''),[date,setDate]=useState(parts?`${parts.year}-${parts.month}-${parts.day}`:''),[order,setOrder]=useState(video.sortOrder||0),[hidden,setHidden]=useState(video.hidden),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function save(e){e.preventDefault();setBusy(true);try{const result=await apiClient.request(`/api/v1/video-library/manage/${video.videoId}`,{method:'PUT',body:JSON.stringify({folder,title,serviceDate:date?`${date}T00:00:00+01:00`:null,sortOrder:Number(order),hidden})});setMessage(result.message);onSaved();}catch(error){setMessage(error.message);}finally{setBusy(false);}}
 return <form onSubmit={save} className={styles.row} aria-label={`Organize ${video.title}`}><div className={styles.rowHeading}><strong>{video.title}</strong><a href={`/live?v=${video.videoId}`} target="_blank" rel="noopener noreferrer">Preview on website ↗</a></div><p>{video.available?'Public and embeddable':'Not available for website playback (private, removed, live or embedding restricted)'} · {new Date(video.publishedAt).toLocaleDateString('en-GB')}</p><div className={styles.fields}>
 <label>Website title (optional)<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={300} placeholder="Use the YouTube title"/></label>
 <label>Folder / category<input value={folder} onChange={e=>setFolder(e.target.value)} list="video-folders" maxLength={160} required placeholder="Services/Sunday Sermon"/></label>
 <label>Service date (optional)<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label>Display order<input type="number" min={-100000} max={100000} value={order} onChange={e=>setOrder(e.target.value)}/></label></div>
 <div className={styles.rowActions}><label><input type="checkbox" checked={hidden} onChange={e=>setHidden(e.target.checked)}/> Hide on website</label><button className={ui.primary} disabled={busy}>{busy?'Saving…':'Save organization'}</button></div>{message&&<p role="status">{message}</p>}
 </form>;
}
export default function YouTubeLibraryManagement(){
 const [data,setData]=useState({items:[],folders:[],total:0,sync:{}}),[page,setPage]=useState(1),[search,setSearch]=useState(''),[query,setQuery]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const role=apiClient.getUserData()?.role;const roleName=String(typeof role==='string'?role:role?.name||'').toLowerCase();const permitted=['superadmin','churchmedia'].includes(roleName);
 const load=useCallback(async()=>{if(!permitted)return;try{setData(await apiClient.request(`/api/v1/video-library/manage/list?${new URLSearchParams({page:String(page),search:query})}`));setError('');}catch(error){setError(error.message);}},[page,query,permitted]);
 useEffect(()=>{load();const timer=setInterval(()=>{if(!document.hidden)load();},15000);return()=>clearInterval(timer);},[load]);
 async function sync(){setBusy(true);try{const result=await apiClient.request('/api/v1/video-library/manage/sync',{method:'POST'});setNotice(result.message);load();}catch(error){setError(error.message);}finally{setBusy(false);}}
 if(!permitted)return <div className={ui.page}><h1>YouTube video organization</h1><p>This area is available to Church Media and Superadmin.</p></div>;
 const folders=[...new Set(['Services/Sunday Sermon','Services/Wednesday Services','Services/Other recordings','Shorts',...(data.folders||[])])];
 return <div className={ui.page}><header className={ui.header}><div><p className={ui.eyebrow}>WATCH LIBRARY</p><h1>YouTube video organization</h1><p>Organize the connected church channel on Dayspring. These changes do not edit or delete videos on YouTube.</p></div><div className={ui.actions}><a href="/live" className={ui.button}>Open watch page ↗</a><button className={ui.primary} disabled={busy||data.sync?.status==='Syncing'} onClick={sync}>{data.sync?.status==='Syncing'?'Importing…':'Sync all channel videos'}</button></div></header>
 <section className={ui.card}><h2>Collections and monthly archives</h2><p>Use a folder such as Services/Sunday Sermon, Services/Wednesday Services, or Shorts. Create your own folders with / between levels, up to four levels. Months are grouped automatically from the service date or YouTube upload date. Lower display-order numbers appear first.</p><p>Clear Sunday / Wednesday titles and #Shorts titles are categorized automatically. Review Other recordings and assign Shorts manually where needed; YouTube does not expose a dependable Shorts flag for every video.</p><p>Import: <strong>{data.sync?.status||'Waiting'}</strong>{data.sync?.lastSuccess?` · Last completed ${new Date(data.sync.lastSuccess).toLocaleString()} · ${data.sync.imported} channel videos`:''}</p>{data.sync?.status==='NotConfigured'&&<p>Connect the church YouTube account in Settings. Existing credentials are used; nothing is overwritten.</p>}</section>
 {notice&&<p role="status" style={{margin:'16px 0'}}>{notice}</p>}{error&&<p role="alert" style={{margin:'16px 0'}}>{error}</p>}
 <form className={styles.search} onSubmit={e=>{e.preventDefault();setQuery(search);setPage(1);}}><label>Search videos<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Title"/></label><button>Search</button><span>{data.total} videos</span></form>
 <datalist id="video-folders">{folders.map(x=><option key={x} value={x}/>)}</datalist>
 <div className={styles.list}>{data.items.map(video=><VideoRow key={video.videoId} video={video} onSaved={load}/>)}</div>
 {!data.items.length&&<p>No imported videos found. Request a sync to fetch the connected channel.</p>}
 {data.total>24&&<div className={ui.actions} style={{marginTop:20}}><button disabled={page===1} onClick={()=>setPage(x=>x-1)}>Previous</button><span>Page {page} of {Math.ceil(data.total/24)}</span><button disabled={page*24>=data.total} onClick={()=>setPage(x=>x+1)}>Next</button></div>}
 </div>;
}
