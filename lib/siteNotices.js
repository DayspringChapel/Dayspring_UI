export function noticeIsActive(item, now = Date.now()) {
    if (!item?.enabled) return false;
    const start = item.startsAt ? Date.parse(item.startsAt) : -Infinity;
    const end = item.endsAt ? Date.parse(item.endsAt) : Infinity;
    return start <= now && now < end;
}

export const SEASON_THEMES = [
    {id:'none',label:'Default appearance'},
    {id:'christmas',label:'Christmas'},
    {id:'new-year',label:'New Year'},
    {id:'easter',label:'Easter'},
];
export function normalizeSiteNotices(value = {}) {
    const old=value.christmas;
    const season=value.season || (old ? {theme:'christmas',enabled:old.enabled,decorateLogo:true,pageAccents:true,showGreeting:true,greeting:old.greeting,startsAt:old.startsAt,endsAt:old.endsAt} : {theme:'none',enabled:false,decorateLogo:true,pageAccents:true,showGreeting:false,startsAt:null,endsAt:null});
    return {...value,season:{...season,showGreeting:false,greeting:''},messages:value.messages||[],includeUpcomingEvents:value.includeUpcomingEvents!==false,excludedEventIds:value.excludedEventIds||[]};
}
export function activeSeason(value,now=Date.now()) { return value?.theme!=='none'&&noticeIsActive(value,now)?value:null; }
export function canManageSiteNotices(user) { const role=typeof user?.role==='string'?user.role:user?.role?.name;return ['churchAdmin','churchMedia','superAdmin'].includes(role); }

export function bannerMessageStatus(item,now=Date.now()) {
    if(!item.enabled)return 'Stopped';
    if(item.endsAt&&Date.parse(item.endsAt)<=now)return 'Ended';
    if(item.startsAt&&Date.parse(item.startsAt)>now)return 'Scheduled';
    return 'Displaying';
}
export const SEASON_COLOURS={
    christmas:{navigation:'#fff4e7',ink:'#234b3a',accent:'#b28a34',footer:'#153b2b'},
    'new-year':{navigation:'#fff7df',ink:'#253453',accent:'#c49a32',footer:'#182943'},
    easter:{navigation:'#f2e9fa',ink:'#53366e',accent:'#9161b1',footer:'#342044'},
};

export function visibleBannerEvents(events,settings) {
    if(settings.includeUpcomingEvents===false)return [];
    const excluded=new Set((settings.excludedEventIds||[]).map(id=>String(id).toLowerCase()));
    return events.filter(event=>!excluded.has(String(event.id).toLowerCase()));
}
