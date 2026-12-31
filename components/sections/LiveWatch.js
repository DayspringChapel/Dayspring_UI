'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import apiClient from '@/lib/apiClient';
import {activeLiveStreams,liveEmbedUrl,liveYouTubeVideoId} from '@/lib/livePlayer';
import LiveCommunity from './LiveCommunity';
import LivePlayer from './LivePlayer';
import WatchShare from '@/components/WatchShare';
import styles from './LiveWatch.module.css';

export default function LiveWatch(){
 const [settings,setSettings]=useState(null),[error,setError]=useState(''),[selected,setSelected]=useState('youtube'),[busy,setBusy]=useState(false),[origin,setOrigin]=useState(''),[recording,setRecording]=useState(null),[recordingError,setRecordingError]=useState('');
 const request=useRef(null),mounted=useRef(false),lastLive=useRef(undefined),videoRequest=useRef(null);
 const refresh=useCallback(async()=>{
  if(request.current)return;const controller=new AbortController();request.current=controller;const timeout=setTimeout(()=>controller.abort(),15000);setBusy(true);
  try{const response=await fetch('/api/livestream',{cache:'no-store',signal:controller.signal});if(!response.ok)throw new Error();const value=await response.json();if(mounted.current){setSettings(value);setError('');window.dispatchEvent(new CustomEvent('dayspring:live-status',{detail:activeLiveStreams(value).length>0}));}}
  catch{if(mounted.current)setError('We could not refresh the broadcast. Check your connection and try again.');}
  finally{clearTimeout(timeout);request.current=null;if(mounted.current)setBusy(false);}
 },[]);
 const openFromUrl=useCallback(async()=>{
  videoRequest.current?.abort();const id=new URL(window.location.href).searchParams.get('v');setRecordingError('');
  if(!id){setRecording(null);return;}
  if(!/^[A-Za-z0-9_-]{11}$/.test(id)){setRecordingError('This recording link is not valid.');return;}
  const controller=new AbortController();videoRequest.current=controller;
  try{const value=await apiClient.request(`/api/v1/video-library/${id}`,{signal:controller.signal});if(!controller.signal.aborted)setRecording(value);}
  catch{if(!controller.signal.aborted)setRecordingError('This recording is unavailable. Choose another video below.');}
 },[]);
 useEffect(()=>{
  mounted.current=true;setOrigin(window.location.origin);openFromUrl();refresh();
  const visible=()=>{if(!document.hidden)refresh();};const timer=setInterval(visible,30000);
  window.addEventListener('focus',visible);window.addEventListener('online',visible);window.addEventListener('popstate',openFromUrl);document.addEventListener('visibilitychange',visible);
  return()=>{mounted.current=false;clearInterval(timer);request.current?.abort();videoRequest.current?.abort();window.removeEventListener('focus',visible);window.removeEventListener('online',visible);window.removeEventListener('popstate',openFromUrl);document.removeEventListener('visibilitychange',visible);};
 },[refresh,openFromUrl]);
 const streams=activeLiveStreams(settings||{}),liveStream=streams.find(x=>x.platform===selected)||streams[0];
 const liveKey=liveStream?`${liveStream.platform}:${liveStream.url}`:null;
 useEffect(()=>{
  if(!settings)return;
  if(liveKey&&lastLive.current!==undefined&&lastLive.current!==liveKey){setRecording(null);setRecordingError('');videoRequest.current?.abort();const url=new URL(window.location.href);url.searchParams.delete('v');window.history.replaceState(null,'',url.pathname+url.search);}
  lastLive.current=liveKey;
 },[liveKey,settings]);
 function backToLive(){videoRequest.current?.abort();setRecording(null);setRecordingError('');window.history.pushState(null,'','/live');window.scrollTo({top:0,behavior:'instant'});}
 const stream=recording?{platform:'youtube',label:'YouTube',url:`https://www.youtube.com/watch?v=${recording.videoId}`,embedAllowed:true}:liveStream;
 const videoId=recording?.videoId||liveYouTubeVideoId(stream);const embed=stream?liveEmbedUrl(stream,origin):null;
 // Automatic discovery returns the current YouTube snippet title in Description.
 // Manual descriptions are free-form notes, so they must not become service headings.
 const title=recording?.title||settings?.livePageTitle?.trim()||stream?.title||(stream?.platform==='youtube'&&(settings?.youTubeAutoDetect??settings?.youtubeAutoDetect??true)?stream.description:undefined);
 const player=stream?<article className={styles.card} aria-label="Livestream player" data-recording={!!recording}><LivePlayer key={`${stream.platform}:${stream.url}:${!!recording}`} stream={stream} embed={embed} recording={!!recording} title={title}/>{recording&&<p className={styles.recordingStats}>{Number(recording.views||0).toLocaleString()} YouTube views · {new Date(recording.date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Lagos'})}</p>}</article>:<article className={styles.card} aria-label="Livestream player"><div className={styles.empty} role="status"><span className={styles.symbol}>▶</span><h2>{settings?'We’re not broadcasting right now':'Checking for a live broadcast…'}</h2><p>Watch previous services below, or join us here when the next service begins.</p><a href="#previous-videos" className={styles.primary}>Explore previous videos</a></div></article>;
 const description=<details className={styles.description}><summary>{recording?recording.folder?.replaceAll('/',' · '):'About this service'}</summary><p>{recording?.description||stream?.description||'Worship with Dayspring Chapel, wherever you are. Join our services and share the website link with family and friends.'}</p></details>;
 return <section className={styles.page}><div className={styles.inner}>
  <div className={styles.breadcrumb}><Link href="/">Home</Link><span>/</span><h1>Watch live</h1>{liveStream&&<span className={styles.live}>● LIVE NOW</span>}{liveStream&&recording&&<button className={styles.backLive} onClick={backToLive}>● Back to live</button>}</div>
  {error&&<p className={styles.error} role="alert">{error} <button disabled={busy} onClick={refresh}>Try again</button></p>}
  {recordingError&&<p className={styles.error} role="alert">{recordingError}</p>}
  {streams.length>1&&!recording&&<div className={styles.platforms} aria-label="Watch on a platform">{streams.map(x=><button key={x.platform} aria-pressed={stream?.platform===x.platform} onClick={()=>setSelected(x.platform)}>{x.label}</button>)}</div>}
  {videoId?<LiveCommunity key={`${videoId}:${!recording}`} videoId={videoId} live={!recording} actions={<WatchShare video={recording} active={!!liveStream&&!error}/>} details={description}>{player}</LiveCommunity>:<div>{player}<div style={{marginTop:12}}><WatchShare active={!!liveStream&&!error}/></div></div>}
  <section id="previous-videos" className={styles.description} style={{marginTop:32}} aria-labelledby="previous-videos-heading"><h2 id="previous-videos-heading">Previous videos</h2><p>Explore sermons, HCC highlights and weekly highlights in our library.</p><Link href="/library#videos" className={styles.primary} style={{marginTop:12}}>Browse video library →</Link></section>
 </div></section>;
}
