'use client';
import { useEffect, useState } from 'react';
import { noticeIsActive, normalizeSiteNotices, activeSeason } from './siteNotices';
export default function useSiteNotices() {
    const [state,setState] = useState({data:null,now:0,offset:0});
    useEffect(()=>{
        let active=true, pending=false; const controller=new AbortController();
        const load=async()=>{if(pending||document.hidden)return;pending=true;try{const response=await fetch('/api/backend/api/v1/site-settings/notices',{cache:'no-store',signal:controller.signal});if(!response.ok)return;const data=normalizeSiteNotices(await response.json());const now=Date.parse(data.serverNow)||Date.now();if(active)setState({data,now,offset:now-Date.now()});}catch{/* Public navigation remains usable if notices cannot load. */}finally{pending=false;}};
        load();const poll=setInterval(load,60000);
        // Expiry still restores the default display when the next network read fails.
        const tick=setInterval(()=>setState(current=>current.data?{...current,now:Date.now()+current.offset}:current),1000);
        window.addEventListener('focus',load);document.addEventListener('visibilitychange',load);
        return()=>{active=false;controller.abort();clearInterval(poll);clearInterval(tick);window.removeEventListener('focus',load);document.removeEventListener('visibilitychange',load);};
    },[]);
    return {season:activeSeason(state.data?.season,state.now),includeUpcomingEvents:state.data?.includeUpcomingEvents!==false,excludedEventIds:state.data?.excludedEventIds||[],messages:(state.data?.messages||[]).filter(item=>noticeIsActive(item,state.now))};
}
