export function noticeIsActive(item, now = Date.now()) {
    if (!item?.enabled) return false;
    const start = item.startsAt ? Date.parse(item.startsAt) : -Infinity;
    const end = item.endsAt ? Date.parse(item.endsAt) : Infinity;
    return start <= now && now < end;
}
