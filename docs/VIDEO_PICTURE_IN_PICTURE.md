# Floating video and picture-in-picture

All playable video surfaces share `VideoPlayerFrame`: the live player, archive recordings, library sermons, sermon detail, event video attachments and admin previews. Decorative muted/looping hero backgrounds are excluded. Once an embedded video is opened, **Mini player** keeps it visible in a small player while the viewer scrolls within the page. **Return to video** restores its normal position and scrolls to it; Escape also leaves mini mode. Only one player can float at a time.

The mini player works with YouTube and other embedded livestreams without moving/reloading their iframe. It stays inside the current browser page; changing pages unmounts the player as before. Playback state, provider controls and live telemetry continue using the same original element. Mobile/PWA size and safe-area bounds are respected.

Uploaded HTML video players additionally show **Picture-in-picture** when the browser supports the native API or Safari presentation mode. Start playback to load video metadata before opening native PiP. The browser then controls its outside-tab floating window. Closing it restores normal presentation; denied requests show a short message and leave Mini player available. Navigating away closes an active native PiP player owned by the component.

YouTube iframe permissions already include `picture-in-picture` and remain enabled. Whether the embedded provider/browser offers its own outside-tab PiP is outside the parent website's control. The shared Mini player is the cross-browser fallback and does not claim to be an operating-system PiP window. No iframe is moved to another document, which would reload the video. No streaming provider, permission policy, secret or database configuration changes are required.

Validation uses local browser fixtures for floating playback without iframe reloads, return/Escape, native API entry/exit/denial, and unsupported browser behavior. Native PiP APIs are simulated in these automated checks; actual operating-system windows depend on the browser/device and user settings.
