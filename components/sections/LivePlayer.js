'use client';
import { useEffect, useRef, useState } from 'react';
import useLiveAudience from '@/lib/useLiveAudience';
import { loadYouTubePlayerApi } from '@/lib/youtubePlayerApi';
import styles from './LiveWatch.module.css';
import VideoPlayerFrame from '@/components/VideoPlayerFrame';
const audienceCounts = new Map();
function LiveFrameContent({embed,title,platform,stream,recording}) {
    const audience=useLiveAudience(stream,!recording);
    const host=useRef(null);const handlers=useRef(null);
    useEffect(()=>{handlers.current={onState:audience.onPlayerState,onError:audience.onPlayerError};},[audience.onPlayerState,audience.onPlayerError]);
    useEffect(()=>{if(recording)return;audienceCounts.set(stream.url,audience.counts);window.dispatchEvent(new CustomEvent('dayspring:live-audience',{detail:{url:stream.url,counts:audience.counts}}));},[audience.counts,stream.url,recording]);
    useEffect(()=>{
        let active=true,player;
        const frame=document.createElement('iframe');frame.src=embed;frame.title=title;frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
        const container=host.current;container.appendChild(frame);
        if(platform==='youtube')loadYouTubePlayerApi().then(YT=>{if(active)player=new YT.Player(frame,{events:{onReady:event=>{if(active)handlers.current.onState(event.target.getPlayerState());},onStateChange:event=>{if(active)handlers.current.onState(event.data);},onError:()=>{if(active)handlers.current.onError();}}});}).catch(()=>{ /* The iframe remains playable even if statistics are blocked. */ });
        return()=>{active=false;try{player?.destroy();}catch{}container.replaceChildren();};
    },[embed,title,platform]);
    return <div ref={host} />;
}
function PlayerFrame(props) {
    return <VideoPlayerFrame playerKey={`live:${props.embed}`} title={props.title} className={styles.player}><LiveFrameContent {...props} /></VideoPlayerFrame>;
}
export default function LivePlayer({stream,embed,recording=false,title}) {
    const audience=useLiveAudience(stream,!recording&&!embed);
    const [embeddedCounts,setEmbeddedCounts]=useState(null);
    useEffect(()=>{let active=true;Promise.resolve().then(()=>{if(active)setEmbeddedCounts(audienceCounts.get(stream.url)||null);});const update=event=>{if(event.detail.url===stream.url)setEmbeddedCounts(event.detail.counts);};window.addEventListener('dayspring:live-audience',update);return()=>{active=false;window.removeEventListener('dayspring:live-audience',update);};},[stream.url]);
    const counts=embed?embeddedCounts:audience.counts;
    return <>
        {embed?<PlayerFrame embed={embed} title={recording?title||'Service recording':`${stream.label} Live Stream`} platform={stream.platform} stream={stream} recording={recording}/>:<div className={styles.empty}><h2>This video cannot be embedded</h2><p>{stream.platform==='instagram'?'This platform opens its live player in its own app or website.':'The video owner or YouTube has restricted website playback.'}</p><a className={styles.primary} href={stream.url} onClick={audience.onOutbound} target="_blank" rel="noopener noreferrer">Open original video ↗</a></div>}
        <div className={styles.caption}><h2>{title||'Live service | Dayspring Chapel'}</h2><div className={styles.channel}><span className={styles.channelMark}>D</span><div><strong>Dayspring Chapel VLBC</strong><p>Join our services</p></div></div></div>
        {!recording && <div className={styles.audience} aria-label="Website livestream audience">
            <span title="Browsers reporting active playback on this website within the last 45 seconds. Updated approximately every 15 seconds."><strong>{counts?.playbackMeasured===false?'—':counts?counts.watching.toLocaleString():'—'}</strong> watching here</span>
            <span title="Playback sessions started on this website for this broadcast. Refreshing and playing again can create another view; this is not YouTube’s official view count."><strong>{counts?.playbackMeasured===false?'—':counts?counts.views.toLocaleString():'—'}</strong> website views</span>
        </div>}
    </>;
}
