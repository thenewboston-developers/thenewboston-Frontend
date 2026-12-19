import {useContext, useEffect} from 'react';
import {Bookmark} from 'lucide-react';

import {SFC} from 'types';
import {SavedKind} from 'types/savedItems';

import {SavedItemsContext, savedKey} from './context';
import * as S from './Styles';

interface SaveButtonProps {
  inSaved?: boolean;
  kind: SavedKind;
  size?: number;
  targetId: number;
}

const SaveButton: SFC<SaveButtonProps> = ({className, inSaved = false, kind, size = 18, targetId}) => {
  const saved = useContext(SavedItemsContext);
  const ensureLoaded = saved?.ensureLoaded;
  const key = savedKey(kind, targetId);

  useEffect(() => {
    ensureLoaded?.();
  }, [ensureLoaded]);

  if (!saved) return null;
  const isSaved = inSaved || !!saved.keys?.has(key);
  const retry = !saved.keys && saved.failed;
  const action = isSaved ? 'Remove from Saved' : 'Save for later';
  const label = retry ? 'Retry loading saved items' : action;

  return (
    <S.Button
      aria-label={label}
      aria-pressed={isSaved}
      className={className}
      data-private
      disabled={(!saved.keys && !retry) || saved.pending.has(key)}
      onClick={() => (retry ? saved.refresh() : saved.update(kind, targetId, !isSaved))}
      title={label}
      type="button"
    >
      <Bookmark aria-hidden fill={isSaved ? 'currentColor' : 'none'} size={size} />
    </S.Button>
  );
};

export default SaveButton;
