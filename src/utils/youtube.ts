export const getYouTubeThumbnail = (videoId: string) =>
  `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;

/**
 * The first YouTube video linked in a post or chat message.
 */
export const extractYouTubeVideoId = (text: string): string | null => {
  // Any youtube.com host, such as the m.youtube.com links that phones share
  const urlPattern = /https?:\/\/(?:(?:[\w-]+\.)?youtube\.com|youtu\.be)[^\s]+/gi;
  const matches = text.match(urlPattern);

  if (!matches) return null;

  for (const match of matches) {
    let url: URL | null = null;

    try {
      // Keep punctuation surrounding a pasted link out of the video ID.
      url = new URL(match.replace(/[.,!?;:'")\]}>]+$/, ''));
    } catch (error) {
      url = null;
    }

    if (url) {
      const host = url.host.replace(/^www\./, '');
      const pathParts = url.pathname.split('/').filter(Boolean);

      if (host === 'youtu.be' && pathParts[0]) {
        return pathParts[0];
      }

      if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
        if (url.searchParams.get('v')) {
          return url.searchParams.get('v');
        }

        if (['embed', 'live', 'shorts'].includes(pathParts[0]) && pathParts[1]) {
          return pathParts[1];
        }
      }
    }
  }

  return null;
};
