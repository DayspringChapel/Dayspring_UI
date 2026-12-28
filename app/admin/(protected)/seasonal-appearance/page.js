'use client';
import PublicNoticesSettings from '@/components/admin/PublicNoticesSettings';
import apiClient from '@/lib/apiClient';
import NoAccess from '@/components/admin/NoAccess';
import {canManageSiteNotices} from '@/lib/siteNotices';
export default function Page(){if(!canManageSiteNotices(apiClient.getUserData()))return <NoAccess/>;return <div style={{maxWidth:1100,margin:'0 auto',padding:'24px 16px'}}><PublicNoticesSettings mode='season'/></div>;}
