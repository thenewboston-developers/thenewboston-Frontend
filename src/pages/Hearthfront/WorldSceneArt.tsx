import {useState} from 'react';

import {worldImageSources} from './worldImageSources';

/** A full-width page scene with the original composition and a safe fallback. */
export default function WorldSceneArt({
  filename,
  className,
  alt = '',
  sizes = '(max-width: 740px) calc(100vw - 40px), (max-width: 980px) calc(100vw - 50px), (max-width: 1200px) calc(100vw - 64px), (max-width: 1440px) calc(100vw - 96px), 1344px',
}: {
  filename: string;
  className?: string;
  alt?: string;
  sizes?: string;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const sources = worldImageSources(filename);
  const responsive = failedImage !== filename && !!sources.srcSet;
  return (
    <picture>
      {responsive && <source type="image/webp" srcSet={sources.srcSet} sizes={sizes} />}
      <img
        className={className}
        src={sources.original}
        width={sources.width}
        height={sources.height}
        alt={alt}
        fetchPriority="high"
        decoding="async"
        onError={responsive ? () => setFailedImage(filename) : undefined}
      />
    </picture>
  );
}
