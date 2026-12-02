'use client';
import {useState} from 'react';
import {LIVE_PAGE_URL} from '@/lib/livePlayer';
import {readLiveStatus} from '@/lib/useLiveStatus';
export default function WatchShare({video,active}){
 const [status,setStatus]=useState('');
 const url=video?`${LIVE_PAGE_URL}?v=${encodeURIComponent(video.videoId)}`:LIVE_PAGE_URL;
 async function share(){if(!video&&!active)return;try{if(!video&&!await readLiveStatus()){setStatus('Sharing is available when a broadcast is live.');return;}if(navigator.share)await navigator.share({title:video?.title||'Dayspring Chapel live',url});else await navigator.clipboard.writeText(url);setStatus('Website link shared or copied.');}catch(error){if(error.name!=='AbortError')setStatus('Copy the website link below.');}}
 return <div style={{marginLeft:'auto'}}><button type="button" disabled={!video&&!active} onClick={share} aria-label={video?'Share video':'Share livestream'} style={{background:'#c55a17',color:'#fff',borderColor:'#c55a17'}}>↗ Share</button>{status&&<div style={{fontSize:11,marginTop:6,maxWidth:230}}><span role="status">{status}</span>{(video||active)&&!status.startsWith('Sharing is available')&&<input aria-label="Website watch link" value={url} readOnly onFocus={e=>e.target.select()} style={{width:'100%',color:'#172b43',background:'#fff',border:'1px solid #dce3ec',padding:6,borderRadius:5}} />}</div>}</div>;
}
