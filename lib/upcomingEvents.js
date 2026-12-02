export function eventStart(event) {
    return Date.parse(event.eventDate || event.datetime || '');
}

export function eventLastDayEnds(event) {
    const start = eventStart(event);
    const end = Date.parse(event.endDate || event.eventEndDate || event.EndDate || '');
    if (!Number.isFinite(start)) return NaN;
    const last = new Date(Number.isFinite(end) ? Math.max(start, end) : start);
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(last).map(part => [part.type, part.value]));
    // Church time is WAT (UTC+1). Keep the alert until midnight after the event's final day.
    return Date.parse(`${parts.year}-${parts.month}-${parts.day}T00:00:00+01:00`) + 86400000;
}

export function imminentEvents(events, now = Date.now()) {
    const cutoff = now + 14 * 86400000;
    return events.filter(event => event.isPublished === true && !event.isArchived &&
        eventStart(event) <= cutoff && eventLastDayEnds(event) > now)
        .sort((a, b) => eventStart(a) - eventStart(b) || String(a.id || a.heading || '').localeCompare(String(b.id || b.heading || '')));
}

export function nextImminentEvent(events, now = Date.now()) {
    return imminentEvents(events, now)[0] || null;
}

export function eventCountdown(date, now = Date.now()) {
    const seconds = Math.max(0, Math.floor((Date.parse(date) - now) / 1000));
    if (!Number.isFinite(seconds)) return '';
    if (!seconds) return 'Starting now';
    return `${Math.floor(seconds / 86400)}d ${Math.floor(seconds % 86400 / 3600)}h ${Math.floor(seconds % 3600 / 60)}m ${seconds % 60}s`;
}
