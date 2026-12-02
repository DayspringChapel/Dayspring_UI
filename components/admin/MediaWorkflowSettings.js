'use client';
import {useEffect,useState} from 'react';
import apiClient from '@/lib/apiClient';
import ui from './Management.module.css';
const buttonStyle={background:'#fff',color:'#24344b',border:'1px solid #c7d1df',borderRadius:8,padding:'12px 16px',minHeight:44};
export default function MediaWorkflowSettings(){
    const [policy,setPolicy]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
    const role=apiClient.getUserData()?.role;
    const canChange=String(typeof role==='string'?role:role?.name||'').toLowerCase()==='superadmin';
    useEffect(()=>{if(!canChange)return;const controller=new AbortController();apiClient.request('/api/v1/MediaContent/workflow-settings',{signal:controller.signal}).then(value=>{if(!controller.signal.aborted)setPolicy(value);}).catch(error=>{if(!controller.signal.aborted)setMessage(error.message);});return()=>controller.abort();},[canChange]);
    if(!canChange)return null;
    async function change(field){if(busy||!policy)return;setBusy(true);try{const result=await apiClient.request('/api/v1/MediaContent/workflow-settings',{method:'PUT',body:JSON.stringify({approvalRequired:policy.approvalRequired,youTubeSermonApprovalRequired:policy.youTubeSermonApprovalRequired??true,[field]:!policy[field]})});setPolicy(result);setMessage(result.message);}catch(error){setMessage(error.message);}finally{setBusy(false);}}
    return <aside className={ui.card} style={{marginBottom:24,color:'#24344b'}} aria-label="Media approval policy">
        <h2 style={{color:'#172b43'}}>Media approval policy</h2>
        <p style={{color:'#526177'}}>Only Superadmin can waive or restore approval. These policies apply to new submissions. Open an existing item&apos;s details to change its approval individually.</p>
        {!policy?<p>Loading the approval policy…</p>:<div style={{display:'grid',gap:18,marginTop:16}}>
            <div><h3>All media</h3><p>{policy.approvalRequired?'Approval is required. Submissions follow Media → Church Admin → Superadmin.':'Approval is waived for all new media submissions.'} Superadmin may publish directly.</p><button style={buttonStyle} disabled={busy} onClick={()=>change('approvalRequired')}>{policy.approvalRequired?'Disable approval for new submissions':'Require approval for new submissions'}</button></div>
            <div style={{borderTop:'1px solid #dfe5ee',paddingTop:16}}><h3>YouTube sermon videos</h3><p>{!policy.approvalRequired?'The all-media waiver currently takes precedence. Require approval for all media to use this selective policy.':policy.youTubeSermonApprovalRequired!==false?'YouTube videos submitted as Sermon Video require approval.':'Approval is waived only for YouTube videos submitted as Sermon Video. Other media keeps its normal workflow.'}</p><button style={buttonStyle} disabled={busy||!policy.approvalRequired} onClick={()=>change('youTubeSermonApprovalRequired')}>{policy.youTubeSermonApprovalRequired!==false?'Waive approval for YouTube sermons':'Restore approval for YouTube sermons'}</button></div>
        </div>}
        <p style={{color:'#526177',marginTop:16}}>Waiving approval makes content ready to publish. In Media → Publishing, publish it to the website as Sermon Video to display it in Sermons. This does not publish automatically or remove already published sermons.</p>
        {message&&<p role="status">{message}</p>}
    </aside>;
}
