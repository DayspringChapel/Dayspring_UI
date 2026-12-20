'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import Image from '@/components/PublicImage';
import VideoEmbed from '@/components/VideoEmbed';
import apiClient from '@/lib/apiClient';
import {videoCollectionLabel} from '@/lib/videoCollections';
import styles from './HighlightsSection.module.css';

export default function HighlightsSection(){
 const [videos,setVideos]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[expanded,setExpanded]=useState(null),[revision,setRevision]=useState(0);
 useEffect(()=>{
  let active=true;
  async function load(){try{const value=await apiClient.request('/api/v1/video-library?folder=Highlights&page=1&pageSize=5');if(active){setVideos(value.items||[]);setError('');}}catch{if(active)setError('Highlights could not be loaded. Please try again.');}finally{if(active)setLoading(false);}}
  load();const refresh=()=>{if(!document.hidden)load();};window.addEventListener('focus',refresh);
  return()=>{active=false;window.removeEventListener('focus',refresh);};
 },[revision]);
 return <section className={styles.section} aria-labelledby="highlights-heading"><header><div><p className={styles.eyebrow}>MOMENTS TO REMEMBER</p><h2 id="highlights-heading">Latest highlights</h2><p>Relive HCC celebrations and highlights from our week.</p></div><Link className={styles.more} href="/library#videos">See more →</Link></header>
 {error?<p role="alert">{error} <button onClick={()=>setRevision(x=>x+1)}>Try again</button></p>:loading?<p role="status">Loading highlights…</p>:!videos.length?<p>Highlights will appear here as they are added. Explore previous videos in the library.</p>:<div className={styles.grid}>{videos.map(video=><article className={styles.card} key={video.videoId}><div className={styles.thumbnail}><Image src={video.thumbnail||`https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`} alt={video.title} fill sizes="(max-width:640px) 100vw,(max-width:1024px) 50vw,33vw" className={styles.image}/><span>{videoCollectionLabel(video.folder)}</span></div><div className={styles.content}><time dateTime={video.date}>{new Date(video.date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Lagos'})}</time><h3>{video.title}</h3><button type="button" aria-expanded={expanded===video.videoId} onClick={()=>setExpanded(expanded===video.videoId?null:video.videoId)}>{expanded===video.videoId?'Close player':'▶ Watch highlight'}<span className="sr-only">: {video.title}</span></button></div>{expanded===video.videoId&&<VideoEmbed youtubeUrl={`https://www.youtube.com/watch?v=${video.videoId}`} title={video.title}/>}</article>)}</div>}
 </section>;
}
