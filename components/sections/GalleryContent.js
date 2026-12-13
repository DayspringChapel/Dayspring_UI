'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Image from '@/components/PublicImage';
import apiClient from '@/lib/apiClient';
import listing from './VideoArchive.module.css';
import styles from './GalleryContent.module.css';
const dateLabel=value=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Africa/Lagos'}).format(new Date(value));

export default function GalleryContent(){
 const [data,setData]=useState({items:[],albums:[],months:[],total:0,page:1,pageSize:24}),[album,setAlbum]=useState(''),[source,setSource]=useState(''),[month,setMonth]=useState(''),[search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[loading,setLoading]=useState(true),[error,setError]=useState(''),[viewer,setViewer]=useState(null),[failed,setFailed]=useState({});
 const version=useRef(0),dialog=useRef(null),opener=useRef(null),viewing=viewer!==null;
 const load=useCallback(async()=>{
  const id=++version.current;setLoading(true);setError('');
  try{const value=await apiClient.request(`/api/v1/photo-library?${new URLSearchParams({album,source,month,search:query,page:String(page),pageSize:'24'})}`);if(id===version.current){setData(value);setFailed({});}}
  catch{if(id===version.current)setError('Photos could not be loaded. Please try again.');}
  finally{if(id===version.current)setLoading(false);}
 },[album,source,month,query,page]);
 const invalidate=useCallback(()=>{++version.current;},[]);
 useEffect(()=>{load();return invalidate;},[load,invalidate]);
 useEffect(()=>{
  if(!viewing)return;
  const element=dialog.current,previous=document.body.style.overflow;
  if(!element.open)element.showModal();document.body.style.overflow='hidden';
  return()=>{element.close();document.body.style.overflow=previous;opener.current?.focus();};
 },[viewing]);
 const photo=viewer===null?null:data.items[viewer];
 const change=(setter,value)=>{setViewer(null);setter(value);setPage(1);};
 const step=amount=>setViewer(index=>(index+amount+data.items.length)%data.items.length);
 return <section className={styles.section} aria-label="Photo library"><div className={listing.archive}>
  <header><div><p className={listing.eyebrow}>OUR MOMENTS</p><h2>Photo gallery</h2><p>Explore services, celebrations and life in our community.</p></div><form onSubmit={event=>{event.preventDefault();change(setQuery,search.trim());}}><input aria-label="Search photos" placeholder="Search photos or albums…" value={search} onChange={event=>setSearch(event.target.value)}/><button type="submit">Search</button></form></header>
  <div className={listing.tabs} aria-label="Photo sources">{[['','All photos'],['storage','Church albums'],['instagram','Instagram']].map(([value,label])=><button key={value} type="button" aria-pressed={source===value} onClick={()=>change(setSource,value)}>{label}</button>)}</div>
  <div className={listing.filters}><label>Album<select aria-label="Photo album" value={album} onChange={event=>change(setAlbum,event.target.value)}><option value="">All albums</option>{(data.albums||[]).map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label>Month<select aria-label="Photo month" value={month} onChange={event=>change(setMonth,event.target.value)}><option value="">All months</option>{(data.months||[]).map(value=><option key={value} value={value}>{new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'-01T00:00:00Z'))}</option>)}</select></label><span aria-live="polite">{data.total} {data.total===1?'photo':'photos'}</span></div>
  {error?<div role="alert" className={styles.message}>{error} <button onClick={load}>Try again</button></div>:loading?<div className={listing.grid} role="status" aria-label="Loading photos">{Array.from({length:8},(_,i)=><div className={styles.skeleton} key={i}/>)}</div>:<>
   {source==='instagram'&&['Unavailable','NotConfigured'].includes(data.instagramState)&&<p className={styles.message}>Instagram photos are {data.instagramState==='NotConfigured'?'not connected yet':'temporarily unavailable'}. You can still explore church albums.</p>}
   {data.instagramState==='Partial'&&source==='instagram'&&<p className={styles.message}>Showing the latest Instagram photos. Older posts are available on Instagram.</p>}
   {!data.items?.length?<div className={listing.empty}><h3>No photos found</h3><p>Try another album, month or search.</p><button onClick={()=>{setAlbum('');setSource('');setMonth('');setSearch('');setQuery('');setPage(1);}}>Show all photos</button></div>:<div className={listing.grid}>{data.items.map((item,index)=><button type="button" key={item.id} className={styles.photo} onClick={event=>{opener.current=event.currentTarget;setViewer(index);}} aria-label={`View photo: ${item.title}`}><div className={styles.thumbnail}>{failed[item.id]?<span className={styles.unavailable}>Image unavailable<br/>Open for details</span>:<Image src={item.url} alt={item.title} fill sizes="(max-width:440px) 100vw,(max-width:700px) 50vw,(max-width:1000px) 33vw,25vw" className={styles.image} onError={()=>setFailed(value=>({...value,[item.id]:true}))}/>}<span className={styles.view}>View photo ↗</span></div><h3>{item.title}</h3><p>{item.album}</p><p>{dateLabel(item.date)} · {item.source==='instagram'?'Instagram':'Church album'}</p></button>)}</div>}
   {data.total>data.pageSize&&<nav className={listing.pagination} aria-label="Photo pages"><button disabled={data.page<=1} onClick={()=>setPage(data.page-1)}>Previous</button><span>Page {data.page} of {Math.ceil(data.total/data.pageSize)}</span><button disabled={data.page*data.pageSize>=data.total} onClick={()=>setPage(data.page+1)}>Next</button></nav>}
  </>}
 </div>
 <dialog ref={dialog} className={styles.dialog} aria-label="Photo viewer" onCancel={()=>setViewer(null)} onClick={event=>{if(event.target===event.currentTarget)setViewer(null);}} onKeyDown={event=>{if(event.key==='ArrowLeft'){event.preventDefault();step(-1);}if(event.key==='ArrowRight'){event.preventDefault();step(1);}}}>{photo&&<div className={styles.viewer}>
  <header><span>{viewer+1} of {data.items.length}</span><button autoFocus type="button" onClick={()=>setViewer(null)} aria-label="Close photo viewer">×</button></header>
  <div className={styles.fullImage}>{failed[photo.id]?<p>This image is unavailable. Please try again later.</p>:<Image key={photo.id} src={photo.url} alt={photo.title} fill sizes="(max-width:700px) 94vw, 90vw" className={styles.contain} onError={()=>setFailed(value=>({...value,[photo.id]:true}))}/>}</div>
  <footer><div><h3>{photo.title}</h3><p>{photo.album} · {dateLabel(photo.date)}</p>{photo.description&&photo.description!==photo.title&&<p>{photo.description}</p>}{photo.permalink&&<a href={photo.permalink} target="_blank" rel="noopener noreferrer">View Instagram post ↗</a>}</div>{data.items.length>1&&<nav aria-label="Browse photos"><button type="button" onClick={()=>step(-1)} aria-label="Previous photo">←</button><button type="button" onClick={()=>step(1)} aria-label="Next photo">→</button></nav>}</footer>
 </div>}</dialog></section>;
}
