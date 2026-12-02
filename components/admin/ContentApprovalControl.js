'use client';
import {useState} from 'react';
import apiClient from '@/lib/apiClient';
import styles from './Management.module.css';
export default function ContentApprovalControl({content,onChanged}){
    const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[comment,setComment]=useState('');
    const role=apiClient.getUserData()?.role;
    if(String(typeof role==='string'?role:role?.name||'').toLowerCase()!=='superadmin')return null;
    const waived=content.approvalRequiredOverride===false;
    const canChange=waived?content.workflowStatus===7:[0,1,2,3,4,5,6,12].includes(content.workflowStatus);
    async function change(){setBusy(true);setMessage('');try{const result=await apiClient.request(`/api/v1/MediaContent/${content.id}/approval`,{method:'PUT',body:JSON.stringify({approvalRequired:waived,comment:comment.trim()||null})});await onChanged();setComment('');setMessage(result.message);}catch(error){setMessage(error.message);}finally{setBusy(false);}}
    return <aside className={styles.card} style={{color:'#24344b',marginBottom:18}} aria-label="Content approval controls">
        <h2 style={{color:'#172b43',fontSize:18,fontWeight:700}}>Approval for this item</h2>
        <p style={{color:'#526177',margin:'10px 0'}}>{waived?'Approval was waived for this item. Restore it before publication to return it to its previous review stage.':'Superadmin can waive approval for this item without changing the policy for other content.'}</p>
        {canChange?<><label style={{display:'block',fontSize:13}}>Reason (optional)<textarea value={comment} onChange={e=>setComment(e.target.value)} maxLength={1000} rows={2} style={{display:'block',width:'100%',margin:'8px 0 12px',padding:10,border:'1px solid #c7d1df',borderRadius:8,background:'#fff',color:'#172b43'}} /></label><button disabled={busy} onClick={change} style={{padding:'12px 16px',minHeight:44,border:'1px solid #c7d1df',borderRadius:8,background:'#fff',color:'#172b43'}}>{busy?'Saving…':waived?'Restore approval for this item':'Waive approval for this item'}</button></>:<p style={{fontSize:13}}>Approval can be changed while content is awaiting review, or while a waived item is ready to publish. Published content is kept online.</p>}
        {message&&<p role="status" style={{marginTop:12}}>{message}</p>}
    </aside>;
}
