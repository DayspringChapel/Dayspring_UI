# Photo library

The public `/gallery` uses the same card grid, search, filters and pagination style as the video archive. Photos from existing image collections/web storage and the configured church Instagram account appear together, newest first. Visitors can filter by source, album and month, open full-size photos, move with the previous/next buttons or arrow keys and close with Escape. The viewer traps focus, restores the opening button and respects mobile/PWA screen sizes. The homepage's latest-photo preview uses the same feed.

Stored images remain managed under the existing **Content → Images** image-collection workflow. This change does not modify uploads, permissions, stored albums or approval settings. The gallery reads HTTPS image URLs already saved in those collections, including Cloudinary-hosted images.

The backend endpoint is `GET /api/v1/photo-library`. Deploy the backend before the frontend; no database migration is needed. It combines stored images with photos read from the existing `SocialMedia:Instagram:UserId` and `AccessToken` settings. Tokens are never included in browser API responses or image URLs. No deployment secret is changed by this feature. The connected account must have permission to read its Instagram media through Meta's API; a public profile URL alone is insufficient.

Only image posts and image children of carousels appear; reels/video files do not. The provider reader reuses results for five minutes, reads up to 500 recent posts per refresh with a twelve-second overall timeout, and uses server-built cursor URLs. A partial catalogue is labelled on the Instagram tab. Old CDN URLs can expire and are refreshed with the provider feed. Unavailable or unconfigured Instagram does not prevent stored photos from loading. Individual unavailable images show a fallback rather than a broken thumbnail.

The source/month/album facet lists cover the available feed rather than only the current page. Instagram months use church time (Africa/Lagos); stored photos use their saved picture date. Search matches titles, captions and album names. Read-only integration does not edit Instagram posts or publish content.
