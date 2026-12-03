import {TribesMessageImage} from 'types/tribes';

import * as S from './Styles';

export interface PicturesProps {
  images: TribesMessageImage[];
  onView: (images: TribesMessageImage[], index: number) => void;
  // Who sent the message, named for those who do not see the pictures
  username: string;
}

// A message shows this many of its pictures. The rest are counted on the last one and seen by opening it.
const MOST_SHOWN = 4;
// A single picture keeps its own shape between these two, so a very tall or very wide one does not take over
const NARROWEST = 0.75;
const WIDEST = 2.4;
const WIDTH = 300;

// The pictures of a message. Each one opens all of them at full size.
const Pictures = ({images, onView, username}: PicturesProps) => {
  const shown = images.slice(0, MOST_SHOWN);
  const hidden = images.length - shown.length;
  const [only] = images;
  const single = images.length === 1;

  const getRatio = (index: number) => {
    if (!single) return shown.length === 3 && index === 0 ? 2 : 1;
    if (!only.width || !only.height) return 1;
    return Math.min(WIDEST, Math.max(NARROWEST, only.width / only.height));
  };

  return (
    <S.Pictures
      $count={shown.length}
      // A small picture is not blown up to the width of a large one
      style={single && only.width ? {width: Math.min(WIDTH, Math.max(140, only.width))} : undefined}
    >
      {shown.map((image, index) => (
        <S.Picture
          $ratio={getRatio(index)}
          $wide={shown.length === 3 && index === 0}
          aria-label={`View picture ${index + 1} of ${images.length} from ${username}`}
          // A picture whose sending began on an earlier visit has nothing to show until the message arrives
          disabled={!image.image}
          key={image.id}
          onClick={() => onView(images, index)}
          type="button"
        >
          {!!image.image && <img alt="" draggable={false} loading="lazy" src={image.image} />}
          {hidden > 0 && index === shown.length - 1 && <S.PictureMore aria-hidden="true">+{hidden}</S.PictureMore>}
        </S.Picture>
      ))}
    </S.Pictures>
  );
};

export default Pictures;
