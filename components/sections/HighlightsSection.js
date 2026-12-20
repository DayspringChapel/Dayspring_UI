'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import Image from '@/components/PublicImage';
import VideoEmbed from '@/components/VideoEmbed';
import apiClient from '@/lib/apiClient';
import {videoCollectionLabel} from '@/lib/videoCollections';
import useLiveStatus from '@/lib/useLiveStatus';
import styles from './HighlightsSection.module.css';

export default function HighlightsSection(){
 const [videos,setVideos]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[selected,setSelected]=useState(null),[revision,setRevision]=useState(0);
 const dialog=useRef(null),trigger=useRef(null),open=selected!==null;
 const live=useLiveStatus(open);
 useEffect(()=>{
  if(!open)return;
  const element=dialog.current,opener=trigger.current,overflow=document.body.style.overflow;
  element.showModal();document.body.style.overflow='hidden';
  return()=>{element.close();document.body.style.overflow=overflow;opener?.focus();};
 },[open]);
 useEffect(()=>{
  let active=true;
  async function load(){try{const value=await apiClient.request('/api/v1/video-library?folder=Highlights&page=1&pageSize=5');if(active){setVideos(value.items||[]);setError('');}}catch{if(active)setError('Highlights could not be loaded. Please try again.');}finally{if(active)setLoading(false);}}
  load();const refresh=()=>{if(!document.hidden)load();};window.addEventListener('focus',refresh);
  return()=>{active=false;window.removeEventListener('focus',refresh);};
 },[revision]);
 return <section className={styles.section} aria-labelledby="highlights-heading"><header><div><p className={styles.eyebrow}>MOMENTS TO REMEMBER</p><h2 id="highlights-heading">Latest highlights</h2><p>Relive HCC celebrations and highlights from our week.</p></div><Link className={styles.more} href="/library#videos">See more →</Link></header>
 {error?<p role="alert">{error} <button onClick={()=>setRevision(x=>x+1)}>Try again</button></p>:loading?<p role="status">Loading highlights…</p>:!videos.length?<p>Highlights will appear here as they are added. Explore previous videos in the library.</p>:<div className={styles.grid}>{videos.map(video=><article className={styles.card} key={video.videoId}><div className={styles.thumbnail}><Image src={video.thumbnail||`https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`} alt={video.title} fill sizes="(max-width:640px) 100vw,(max-width:1024px) 50vw,33vw" className={styles.image}/><span>{videoCollectionLabel(video.folder)}</span></div><div className={styles.content}><time dateTime={video.date}>{new Date(video.date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Lagos'})}</time><h3>{video.title}</h3><button type="button" aria-haspopup="dialog" aria-controls="highlight-player" onClick={event=>{trigger.current=event.currentTarget;setSelected(video);}}>▶ Watch highlight<span className="sr-only">: {video.title}</span></button></div></article>)}</div>}
 <dialog id="highlight-player" ref={dialog} className={styles.dialog} aria-labelledby="highlight-player-title" onCancel={()=>setSelected(null)} onClick={event=>{if(event.target===event.currentTarget)setSelected(null);}}>{selected&&<div className={styles.modalSurface}>
  <header className={styles.modalHeader}><div><p>{videoCollectionLabel(selected.folder)}</p><h3 id="highlight-player-title">{selected.title}</h3></div><button type="button" autoFocus aria-label="Close highlight player" onClick={()=>setSelected(null)}>×</button></header>
  <VideoEmbed key={selected.videoId} youtubeUrl={`https://www.youtube.com/watch?v=${selected.videoId}`} title={selected.title} startPlaying/>
  {live&&<footer className={styles.modalFooter}><span>We’re live now</span><Link href="/live">Watch live now →</Link></footer>}
 </div>}</dialog>
 </section>;
}
