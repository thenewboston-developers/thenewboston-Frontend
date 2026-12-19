import {extractYouTubeVideoId} from './youtube';

describe('extractYouTubeVideoId', () => {
  it.each([
    ['Watch https://www.youtube.com/watch?v=dQw4w9WgXcQ now', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?t=10', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/abc123', 'abc123'],
    ['https://www.youtube.com/embed/abc123', 'abc123'],
    ['https://www.youtube.com/live/abc123?si=share', 'abc123'],
    ['https://m.youtube.com/watch?v=abc123', 'abc123'],
    ['See (https://youtu.be/abc_1-2).', 'abc_1-2'],
    ['Watch https://www.youtube.com/watch?v=abc123!', 'abc123'],
  ])('finds the video in %s', (text, videoId) => {
    expect(extractYouTubeVideoId(text)).toBe(videoId);
  });

  it.each(['No link here', 'https://example.com/watch?v=abc123', 'https://www.youtube.com/'])(
    'finds no video in %s',
    (text) => {
      expect(extractYouTubeVideoId(text)).toBeNull();
    },
  );
});
