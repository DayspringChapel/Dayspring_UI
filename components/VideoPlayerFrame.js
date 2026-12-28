'use client';

import {useCallback, useEffect, useLayoutEffect, useId, useRef, useState} from 'react';
import styles from './VideoPlayerFrame.module.css';
import { usePersistentPlayers } from './PersistentPlayers';
import { clampMiniPlayer } from '@/lib/miniPlayerPosition';

function mediaKey(children) {
    for (const child of Array.isArray(children) ? children : [children]) {
        if (!child?.props) continue;
        if (child.props.src || child.props.embed) return child.props.src || child.props.embed;
        const nested = child.props.children && mediaKey(child.props.children);
        if (nested) return nested;
    }
    return null;
}

export default function VideoPlayerFrame(props) {
    const players = usePersistentPlayers();
    if (!players || props.enabled === false) return <PlayerFrameCore {...props} />;
    return <PersistentPlayerSlot {...props} players={players} />;
}

function PersistentPlayerSlot({ players, playerKey, containerRef, ...props }) {
    const anchor = useRef(null), entry = useRef(null), id = useId(), latest = useRef(props);
    useLayoutEffect(() => { latest.current = props; });
    const key = playerKey || mediaKey(props.children) || props.title || id;
    useLayoutEffect(() => {
        const element = anchor.current;
        entry.current = players.attach(id, element, PlayerFrameCore, latest.current, key);
        return () => { players.detach(entry.current, element); entry.current = null; };
    }, [players, id, key]);
    useLayoutEffect(() => { players.update(entry.current, props); });
    return <div ref={element => { anchor.current = element; if (containerRef) containerRef.current = element; }} data-player-slot="true" style={{width:'100%',aspectRatio:'16 / 9',...props.style}} />;
}

function PlayerFrameCore({children, title='Video', className='', style, containerRef, enabled=true, ready=true, onFloatingChange, onReturnToSource, returnRequest=0}) {
    const ownRef=useRef(null),button=useRef(null),anchor=useRef(null);
    const root=containerRef||ownRef;
    const [floating,setFloating]=useState(false),[ratio,setRatio]=useState('16 / 9');
    const [miniPosition,setMiniPosition]=useState(null),[dragging,setDragging]=useState(false);
    const drag=useRef(null);
    const [native,setNative]=useState(false),[loaded,setLoaded]=useState(false),[nativeActive,setNativeActive]=useState(false),[error,setError]=useState('');
    const [pinned,setPinned]=useState(false),[pinBox,setPinBox]=useState({top:0,left:0,width:0,height:0});
    const pinState=useRef(false),natural=useRef(null),played=useRef(false),suppressed=useRef(false),seen=useRef(false);
    const setPin=useCallback(value=>{pinState.current=value;setPinned(value);},[]);
    const fixed=floating||pinned;
    const modeCallback=useRef(onFloatingChange);
    useLayoutEffect(()=>{modeCallback.current=onFloatingChange;});
    useLayoutEffect(()=>{modeCallback.current?.(floating);},[floating]);
    useEffect(()=>{if(!returnRequest)return;const frame=requestAnimationFrame(()=>{suppressed.current=true;setPin(false);setFloating(false);root.current?.scrollIntoView({block:'center',behavior:'instant'});});return()=>cancelAnimationFrame(frame);},[returnRequest,root,setPin]);

    useLayoutEffect(()=>{
        const element=root.current;
        if(!fixed||!element?.showPopover)return;
        // The top layer escapes transformed/clipped cards without reparenting the
        // iframe. Ordinary fixed positioning remains the older-browser fallback.
        element.setAttribute('popover','manual');
        try{element.showPopover();}catch{element.removeAttribute('popover');}
        return()=>{element.hidePopover?.();element.removeAttribute('popover');};
    },[fixed,root]);

    useEffect(()=>{
        const element=root.current;
        if(!enabled||!ready||floating||nativeActive||style?.position==='absolute'||!element?.closest('.public-site'))return;
        let frame;
        const check=()=>{
            const header=document.querySelector('.public-site > header');
            if(document.querySelector('dialog[open]')||header?.querySelector('[aria-expanded="true"]')){setPin(false);return;}
            const video=element.querySelector('video');
            if(!element.querySelector('iframe')&&!played.current&&(!video||video.paused)){setPin(false);return;}
            const top=Math.max(0,header?.getBoundingClientRect().bottom||0)+8;
            const box=anchor.current?.getBoundingClientRect();if(!box||box.width<1){setPin(false);return;}
            if(box.top>=top&&box.top<innerHeight){seen.current=true;suppressed.current=false;}
            const shouldPin=seen.current&&!suppressed.current&&box.top<top-1;
            if(shouldPin){
                if(!pinState.current){
                    const original=element.getBoundingClientRect();
                    natural.current={width:original.width,height:original.height};
                    if(original.width&&original.height)setRatio(`${original.width} / ${original.height}`);
                    window.dispatchEvent(new CustomEvent('dayspring:mini-player',{detail:element}));
                }
                const width=Math.min(box.width,innerWidth-16),left=Math.max(8,Math.min(box.left,innerWidth-width-8));
                const originalHeight=width*(natural.current?.height||9)/(natural.current?.width||16);
                const height=Math.min(originalHeight,Math.max(80,(innerHeight-top)*.55));
                setPinBox(previous=>previous.top===top&&previous.left===left&&previous.width===width&&previous.height===height?previous:{top,left,width,height});
            }
            setPin(shouldPin);
        };
        const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(check);};
        const play=()=>{played.current=true;suppressed.current=false;schedule();};
        const ended=()=>{played.current=false;schedule();};
        const other=event=>{if(event.detail!==element){suppressed.current=true;setPin(false);}};
        const resize=new ResizeObserver(schedule),observer=new MutationObserver(schedule);
        resize.observe(anchor.current);const header=document.querySelector('.public-site > header');if(header)resize.observe(header);
        observer.observe(element,{childList:true,subtree:true});
        if(header)observer.observe(header,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-expanded']});
        element.addEventListener('play',play,true);element.addEventListener('ended',ended,true);
        window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);window.addEventListener('focusin',schedule);window.addEventListener('dayspring:mini-player',other);
        schedule();
        return()=>{cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();element.removeEventListener('play',play,true);element.removeEventListener('ended',ended,true);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);window.removeEventListener('focusin',schedule);window.removeEventListener('dayspring:mini-player',other);};
    },[enabled,ready,floating,nativeActive,root,setPin,style?.position]);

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
        const escape=event=>{if(event.key==='Escape'&&!document.fullscreenElement){suppressed.current=true;setFloating(false);button.current?.focus();}};
        const otherPlayer=event=>{if(event.detail!==root.current){suppressed.current=true;setFloating(false);}};
        window.addEventListener('keydown',escape);
        window.addEventListener('dayspring:mini-player',otherPlayer);
        return()=>{window.removeEventListener('keydown',escape);window.removeEventListener('dayspring:mini-player',otherPlayer);};
    },[floating,root]);

    function toggleMini(){
        setError('');
        if(!floating&&!pinned){
            window.dispatchEvent(new CustomEvent('dayspring:mini-player',{detail:root.current}));
            const box=root.current.getBoundingClientRect();
            if(box.width&&box.height)setRatio(`${box.width} / ${box.height}`);
            setFloating(true);
        }else{
            if (onReturnToSource?.() === false) return;
            suppressed.current=true;setPin(false);
            setFloating(false);
            requestAnimationFrame(()=>{
                const header=document.querySelector('.public-site > header'),position=anchor.current?.getBoundingClientRect();
                if(header&&position)window.scrollTo({top:scrollY+position.top-header.getBoundingClientRect().bottom-8,behavior:'instant'});
                else root.current?.scrollIntoView({block:'center',behavior:'instant'});
            });
        }
    }

    function visibleViewport() {
        const viewport=window.visualViewport;
        return {left:viewport?.offsetLeft||0,top:viewport?.offsetTop||0,width:viewport?.width||innerWidth,height:viewport?.height||innerHeight};
    }
    function moveMini(position) {
        const box=root.current?.getBoundingClientRect();
        if(box)setMiniPosition(clampMiniPlayer(position,box,visibleViewport()));
    }
    function startDrag(event) {
        if(event.button!==0||event.isPrimary===false)return;
        event.preventDefault();event.currentTarget.focus({preventScroll:true});
        const box=root.current.getBoundingClientRect();
        drag.current={pointer:event.pointerId,x:event.clientX,y:event.clientY,left:box.left,top:box.top};
        event.currentTarget.setPointerCapture(event.pointerId);setDragging(true);
    }
    function dragMini(event) {
        const start=drag.current;if(!start||start.pointer!==event.pointerId)return;
        moveMini({x:start.left+event.clientX-start.x,y:start.top+event.clientY-start.y});
    }
    function endDrag(event) {
        if(drag.current?.pointer!==event.pointerId)return;
        drag.current=null;setDragging(false);
        if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
    }
    function keyboardMove(event) {
        if(event.key==='Home'){event.preventDefault();setMiniPosition(null);return;}
        const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
        if(!direction)return;event.preventDefault();event.stopPropagation();
        const box=root.current.getBoundingClientRect(),step=event.shiftKey?64:16;
        moveMini({x:box.left+direction[0]*step,y:box.top+direction[1]*step});
    }
    useEffect(()=>{
        if(!floating)return;
        const keepVisible=()=>{const box=root.current?.getBoundingClientRect();if(!box)return;setMiniPosition(previous=>{if(!previous)return previous;const next=clampMiniPlayer(previous,box,visibleViewport());return next.x===previous.x&&next.y===previous.y?previous:next;});};
        const resize=new ResizeObserver(keepVisible);resize.observe(root.current);
        window.addEventListener('resize',keepVisible);window.visualViewport?.addEventListener('resize',keepVisible);window.visualViewport?.addEventListener('scroll',keepVisible);
        return()=>{resize.disconnect();window.removeEventListener('resize',keepVisible);window.visualViewport?.removeEventListener('resize',keepVisible);window.visualViewport?.removeEventListener('scroll',keepVisible);};
    },[floating,root]);

    async function toggleNative(){
        const video=root.current?.querySelector('video');
        if(!video)return;
        setError('');
        try{
            setPin(false);
            if(document.pictureInPictureElement===video)await document.exitPictureInPicture();
            else if(video.webkitPresentationMode==='picture-in-picture')video.webkitSetPresentationMode('inline');
            else if(document.pictureInPictureEnabled&&video.requestPictureInPicture)await video.requestPictureInPicture();
            else if(video.webkitSupportsPresentationMode?.('picture-in-picture'))video.webkitSetPresentationMode('picture-in-picture');
        }catch{
            setError('Picture-in-picture could not open. Play the video first, or use Mini player.');
        }
    }

    return <>
        <span ref={anchor} aria-hidden="true" style={{display:'block',width:'100%',height:0}}/>
        {fixed&&style?.position!=='absolute'&&<div aria-hidden="true" style={{width:'100%',aspectRatio:ratio}}/>}
        <div ref={root} className={`${styles.frame} ${className} ${floating?styles.floating:pinned?styles.pinned:''}`} style={{position:'relative',width:'100%',aspectRatio:'16 / 9',...style,'--pin-top':`${pinBox.top}px`,'--pin-left':`${pinBox.left}px`,'--pin-width':`${pinBox.width}px`,'--pin-height':`${pinBox.height}px`,'--mini-x':`${miniPosition?.x||0}px`,'--mini-y':`${miniPosition?.y||0}px`}} data-mini-player={floating?'true':undefined} data-mini-positioned={floating&&miniPosition?'true':undefined} data-mini-dragging={dragging?'true':undefined} data-pinned-player={pinned?'true':undefined}>
            {children}
            {enabled&&ready&&<div className={styles.controls} role="group" aria-label={`${title} player options`}>
                {floating&&<button type="button" className={styles.dragHandle} aria-label="Move mini player" title="Drag to move. Use arrow keys to move, Shift for larger steps, or Home to reset." onPointerDown={startDrag} onPointerMove={dragMini} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag} onKeyDown={keyboardMove}><span aria-hidden="true">✥</span></button>}
                <button ref={button} type="button" onClick={toggleMini} aria-pressed={fixed} title={fixed?'Return the player to its place on the page':'Keep watching in a floating player while scrolling'}>{fixed?'↙ Return to video':'▣ Mini player'}</button>
                {floating&&<button type="button" aria-label="Close mini player" onClick={()=>{
                    const element=root.current; element?.querySelector('video')?.pause();
                    const frame=element?.querySelector('iframe'); if(frame?.src) { try { frame.contentWindow?.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),new URL(frame.src).origin); } catch {} }
                    suppressed.current=true;setPin(false);setFloating(false);
                }}>×</button>}
                {native&&<button type="button" disabled={!loaded} aria-pressed={nativeActive} onClick={toggleNative} title={loaded?'Open the browser picture-in-picture window':'Play the video to enable picture-in-picture'}>{nativeActive?'Exit picture-in-picture':'Picture-in-picture'}</button>}
            </div>}
            {error&&<p className={styles.error} role="status">{error}</p>}
        </div>
    </>;
}
