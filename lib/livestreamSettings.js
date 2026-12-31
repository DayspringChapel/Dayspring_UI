// Keep the browser-facing platform key stable across .NET's YouTube -> youTube casing.
export function normalizeLivestreamSettings(value = {}) {
    const platform = source => ({ active: false, url: '', description: '', embedAllowed: true, ...source });
    return {
        youtube: platform(value.youtube ?? value.youTube),
        youTubeAutoDetect: value.youTubeAutoDetect ?? value.youtubeAutoDetect ?? true,
        youTubeDetectionState: value.youTubeDetectionState ?? 'NotChecked',
        youTubeBroadcastCreated: !!value.youTubeBroadcastCreated,
        facebook: platform(value.facebook),
        instagram: platform(value.instagram),
        imageUrl: value.imageUrl || '',
        livePageTitle: value.livePageTitle || '',
        hideWatchOnline: !!value.hideWatchOnline,
        social: { whatsAppNumber: '', facebookPageUrl: '', instagramPageUrl: '', youTubeChannelId: '', ...value.social },
    };
}
