# YouTube watch page and channel library

The public watch page is `/live`. It uses a large player, service metadata, reactions and website sharing beside a unified chat/comments panel on desktop. Mobile and PWA layouts put the player first and the conversation below it.

## Watch, live priority and share

- The current live service is the default player when available. A new broadcast arriving while a visitor watches an older recording automatically takes priority.
- In automatic YouTube mode, the heading below the live player uses the current broadcast title from YouTube. The existing status refresh updates title edits and new services without reloading the page. Missing titles retain the generic service heading; recording titles remain separate.
- Visitors browse previous recordings in `/library#videos` and open them on the website watch page. **Back to live** returns to an active service. The live page's **Previous videos** section links to the Library rather than repeating its catalogue.
- Public pages with a recording player also show a sticky red **Watch live now** website button while a service is live. It covers library/sermon players, event videos, uploaded video players and archive watch links. It ignores decorative autoplay videos and does not appear on the current live player. Choosing the button opens `/live` and stops the old page/player.
- A recording can be opened and shared directly as `/live?v=YOUTUBE_VIDEO_ID`; the share action always uses `https://www.dayspring-vlbc.org`, never a YouTube watch link.
- Recorded views are not counted as live website viewers. Existing live viewer telemetry, privacy preferences and broadcast controls remain in use.
- A single conversation panel loads website and YouTube comments for the selected recording. Live broadcasts use the existing live-chat bridge. Monthly comment groups are retained. Provider-disabled comments, moderation, embedding restrictions and API availability still apply.

## Import all public channel recordings

The read-only importer uses the existing connected YouTube account and, when set, the channel ID in Settings. It reads the channel's uploads playlist, follows every `nextPageToken`, and imports public video metadata in batches of 50. It never uploads, edits or deletes anything on YouTube, changes OAuth secrets or touches other social settings.

A background check runs after application startup and every 15 minutes while the backend is running. Church Media and Superadmin can request an immediate background sync in **Media → YouTube organization**. A full initial import may take time on a large channel. Quota/connection failures preserve the last successfully imported catalog. Private/unlisted videos are not exposed; removed, live, upcoming or non-embeddable videos are not offered as public recordings. YouTube may still restrict individual embedded playback after import.

Imported channel recordings are an archive of videos already published publicly on YouTube. They do not change the existing approval policy for new media submissions or publish pending Dayspring uploads. No media workflow is silently approved by the importer.

## Organize

Only **Church Media and Superadmin** can edit the catalog. The management API enforces these actual roles.

Default folders are:

- `Services/Sunday Sermon`
- `Services/Wednesday Services`
- `Services/Other recordings`
- `Shorts`

Clear Sunday, Wednesday/midweek and #Shorts title matches supply starting categories. Upload day is not treated as service day. YouTube's standard Data API does not supply a dependable Shorts designation for every video, so staff should review Shorts and Other recordings.

Staff can change each video's website title, folder path, service date, display order and visibility. Folder paths can have up to four levels, including custom root collections. Month/year filters use the service date, or the source upload date if no override exists, in church time (Africa/Lagos). Lower display order appears first, followed by newest service date. Changes survive future source syncs; hiding a video does not delete it from YouTube. Public and manager lists are paginated to avoid oversized function payloads.

## Deployment

Deploy the frontend and backend together and apply `YouTubeWatchLibrary` to `DayspringDbContext`. No Reporting migration is required. Keep the existing YouTube OAuth credentials and social secrets unchanged. The importer needs the existing connection to permit channel/playlist/video reads; a missing or revoked connection is reported on the organization screen.

## Verification

Tests cover more than 50 imported entries, duplicate suppression, preservation of manual organization, unavailable/hidden filtering, church month boundaries, manager-only API actions, live priority, recording deep links, website sharing, both comment sources, Back to live, mobile layout and recorded/live analytics separation. Browser acceptance uses local synthetic videos and never modifies a real broadcast.
