# Highlights and video library

The homepage's **Latest highlights** reads up to five visible recordings in `Highlights/` from the YouTube catalogue. **Watch highlight** opens a responsive popup and attempts playback immediately, retaining the shared mini-player controls. Cards keep their normal height. Close, Escape or tapping the backdrop removes the player to stop playback, restores page scrolling and returns focus to the opening button. **See more** opens `/library#videos`.

The full searchable/monthly **Video library** lives at `/library#videos`, with All videos, Sermons, Highlights, HCC highlights, Weekly highlights and Shorts. Existing `Services/` folders are displayed as Sermons; their stored paths remain compatible. Recordings open at `/live?v=VIDEO_ID`, preserving website sharing, comments and the live shortcut. The live page contains only a **Previous videos → Browse video library** link rather than duplicating the catalogue.

Books are temporarily hidden from the public library and homepage resource cards. The book records and admin management are retained. Audio sermons remain available beneath the video catalogue.

Church Media and Superadmin can open **Media → YouTube organization**, paste a public YouTube recording into **Add a YouTube video**, choose its category, and add it. The server validates the link and reads the connected church channel catalogue using the existing YouTube credentials; only public, embeddable recordings returned by that source are accepted. Private, active-live, restricted and unrelated-channel URLs cannot be added through this action. Titles, descriptions, thumbnails, dates and duration come from YouTube. This action curates the existing public channel catalogue; the separate media upload/approval workflow remains in place.

Set an existing recording's folder to `Highlights/HCC` or `Highlights/Weekly highlights` to include it in homepage highlights. Hide on website removes it from both the library and homepage. Lower display-order numbers appear first, followed by newest service/upload date. Re-adding the same video updates the existing catalogue row rather than creating a duplicate.

During channel sync, unorganised HCC/Hallelujah Christmas Concert titles and Weekly Highlights titles receive the corresponding highlight folder. Manual organisation is preserved. After deploying the backend and frontend, **Sync all channel videos** can reclassify older unorganised catalogue entries immediately. No new migration is required, and social credentials are not changed.
