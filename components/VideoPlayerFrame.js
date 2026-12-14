'use client';

import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import styles from './VideoPlayerFrame.module.css';

// Keep the original player in its React/DOM position. Reparenting a YouTube iframe
// reloads it, so the universal mini player uses CSS rather than moving the iframe.
export default function VideoPlayerFrame({children, title='Video', className='', style, containerRef, enabled=true, ready=true}) {
    const ownRef=useRef(null),button=useRef(null);
    const root=containerRef||ownRef;
    const [floating,setFloating]=useState(false),[ratio,setRatio]=useState('16 / 9');
    const [native,setNative]=useState(false),[loaded,setLoaded]=useState(false),[nativeActive,setNativeActive]=useState(false),[error,setError]=useState('');

    useLayoutEffect(()=>{
        const element=root.current;
        if(!floating||!element?.showPopover)return;
        // The top layer escapes transformed/clipped cards without reparenting the
        // iframe. Ordinary fixed positioning remains the older-browser fallback.
        element.setAttribute('popover','manual');
        try{element.showPopover();}catch{element.removeAttribute('popover');}
        return()=>{element.hidePopover?.();element.removeAttribute('popover');};
    },[floating,root]);

    useEffect(()=>{
        const element=root.current,video=element?.querySelector('video');
        if(!video||!enabled||!ready)return;
        const sync=()=>{
            setNative(!!((document.pictureInPictureEnabled&&video.requestPictureInPicture)||video.webkitSupportsPresentationMode?.('picture-in-picture')));
            setLoaded(video.readyState>=1);
            setNativeActive(document.pictureInPictureElement===video||video.webkitPresentationMode==='picture-in-picture');
        };
        const events=['loadedmetadata','emptied','enterpictureinpicture','leavepictureinpicture','webkitpresentationmodechanged'];
        events.forEach(event=>video.addEventListener(event,sync));sync();
        return()=>{
            events.forEach(event=>video.removeEventListener(event,sync));
            if(document.pictureInPictureElement===video)document.exitPictureInPicture?.().catch(()=>{});
            else if(video.webkitPresentationMode==='picture-in-picture')video.webkitSetPresentationMode?.('inline');
        };
    },[root,enabled,ready]);

    useEffect(()=>{
        if(!floating)return;
        const escape=event=>{if(event.key==='Escape'&&!document.fullscreenElement){setFloating(false);button.current?.focus();}};
        const otherPlayer=event=>{if(event.detail!==root.current)setFloating(false);};
        window.addEventListener('keydown',escape);
        window.addEventListener('dayspring:mini-player',otherPlayer);
        return()=>{window.removeEventListener('keydown',escape);window.removeEventListener('dayspring:mini-player',otherPlayer);};
    },[floating,root]);

    function toggleMini(){
        setError('');
        if(!floating){
            window.dispatchEvent(new CustomEvent('dayspring:mini-player',{detail:root.current}));
            const box=root.current.getBoundingClientRect();
            if(box.width&&box.height)setRatio(`${box.width} / ${box.height}`);
            setFloating(true);
        }else{
            setFloating(false);
            requestAnimationFrame(()=>root.current?.scrollIntoView({block:'center',behavior:'instant'}));
        }
    }

    async function toggleNative(){
        const video=root.current?.querySelector('video');
        if(!video)return;
        setError('');
        try{
            if(document.pictureInPictureElement===video)await document.exitPictureInPicture();
            else if(video.webkitPresentationMode==='picture-in-picture')video.webkitSetPresentationMode('inline');
            else if(document.pictureInPictureEnabled&&video.requestPictureInPicture)await video.requestPictureInPicture();
            else if(video.webkitSupportsPresentationMode?.('picture-in-picture'))video.webkitSetPresentationMode('picture-in-picture');
        }catch{
            setError('Picture-in-picture could not open. Play the video first, or use Mini player.');
        }
    }

    return <>
        {floating&&style?.position!=='absolute'&&<div aria-hidden="true" style={{width:'100%',aspectRatio:ratio}}/>}
        <div ref={root} className={`${styles.frame} ${className} ${floating?styles.floating:''}`} style={{position:'relative',width:'100%',aspectRatio:'16 / 9',...style}} data-mini-player={floating?'true':undefined}>
            {children}
            {enabled&&ready&&<div className={styles.controls} role="group" aria-label={`${title} player options`}>
                <button ref={button} type="button" onClick={toggleMini} aria-pressed={floating} title={floating?'Return the player to its place on the page':'Keep watching in a floating player while scrolling'}>{floating?'↙ Return to video':'▣ Mini player'}</button>
                {native&&<button type="button" disabled={!loaded} aria-pressed={nativeActive} onClick={toggleNative} title={loaded?'Open the browser picture-in-picture window':'Play the video to enable picture-in-picture'}>{nativeActive?'Exit picture-in-picture':'Picture-in-picture'}</button>}
            </div>}
            {error&&<p className={styles.error} role="status">{error}</p>}
        </div>
    </>;
}
