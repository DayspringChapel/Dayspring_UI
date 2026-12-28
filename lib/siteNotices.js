export function noticeIsActive(item, now = Date.now()) {
    if (!item?.enabled) return false;
    const start = item.startsAt ? Date.parse(item.startsAt) : -Infinity;
    const end = item.endsAt ? Date.parse(item.endsAt) : Infinity;
    return start <= now && now < end;
}

export const SEASON_THEMES = [
    {id:'none',label:'Default appearance',greeting:''},
    {id:'christmas',label:'Christmas',greeting:'Merry Christmas from Dayspring Chapel'},
    {id:'new-year',label:'New Year',greeting:'Happy New Year from Dayspring Chapel'},
    {id:'easter',label:'Easter',greeting:'He is risen! Happy Easter from Dayspring Chapel'},
];
export function normalizeSiteNotices(value = {}) {
    const old=value.christmas;
    const season=value.season || (old ? {theme:'christmas',enabled:old.enabled,decorateLogo:true,pageAccents:true,showGreeting:true,greeting:old.greeting,startsAt:old.startsAt,endsAt:old.endsAt} : {theme:'none',enabled:false,decorateLogo:true,pageAccents:true,showGreeting:false,greeting:'',startsAt:null,endsAt:null});
    return {...value,season,messages:value.messages||[],includeUpcomingEvents:value.includeUpcomingEvents!==false};
}
export function activeSeason(value,now=Date.now()) { return value?.theme!=='none'&&noticeIsActive(value,now)?value:null; }
export function canManageSiteNotices(user) { const role=typeof user?.role==='string'?user.role:user?.role?.name;return ['churchAdmin','churchMedia','superAdmin'].includes(role); }
