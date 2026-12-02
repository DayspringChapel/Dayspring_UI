# Upcoming event announcements

The public website shows a warm amber announcement strip when a published, unarchived event is within 14 days of its start time. It remains eligible until midnight after the event day in Africa/Lagos (WAT). The normal event publishing/approval flow is unchanged; drafts and pending events are not advertised.

All eligible events appear nearest-first, with a title, short description, date/time and a link to the existing website event page. The Events navigation alert uses the same nearest event, including the mobile tap preview, and keeps the countdown until its start. After the start time it shows an event-day notice rather than an inaccurate countdown.

The ticker has a Pause/Resume control, pauses on desktop hover, supports keyboard navigation as a stable scrollable list, and respects reduced-motion preferences. Visual copies for seamless movement are hidden from assistive technology and do not trigger extra prefetches. Events are fetched through the existing public event API, shared with the navigation alert, and eligibility is checked periodically and when the page regains focus.

The public event feed uses church-calendar midnight while retaining its two-month published-flyer window. This prevents first-hour local events from disappearing early. No database migration, stored-data update or social configuration change is required for this feature.

Checks include 14-day and end-of-day boundaries, month/year transitions, published-only filtering, nearest-first order, date/time display from another timezone, pause/resume, reduced motion, hover/tap behavior and mobile overflow. Existing live-page, comments, event navigation and video-organization acceptance checks are also run.
