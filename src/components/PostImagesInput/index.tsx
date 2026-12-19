import {ChangeEvent, PointerEvent, useLayoutEffect, useRef, useState} from 'react';
import {mdiImagePlus} from '@mdi/js';
import {Check, ChevronLeft, ChevronRight, Plus, TriangleAlert, X} from 'lucide-react';

import Loader from 'components/Loader';
import {MAX_POST_IMAGES} from 'constants/general';
import {PostImageDraft, PostImageUploadProgress, SFC} from 'types';

import * as S from './Styles';

export interface PostImagesInputProps {
  canAdd?: boolean;
  disabled?: boolean;
  // The image whose upload failed
  failedImageKey?: string | null;
  images: PostImageDraft[];
  // Takes the picked files. With it the images come with their own button to add some and a line that says how
  // many there are.
  onAdd?(files: File[]): void;
  // Opens the file picker of a form that has its own
  onAddClick?(): void;
  onMove(key: string, toIndex: number): void;
  onRemove(key: string): void;
  // The picked files that have been uploaded already
  uploadedImageKeys?: string[];
  uploadProgress: PostImageUploadProgress | null;
}

interface Drag {
  isActive: boolean;
  key: string;
  pointerId: number;
  startX: number;
  startY: number;
}

interface Position {
  left: number;
  top: number;
}

// How far the pointer travels before a press becomes a drag
const DRAG_THRESHOLD = 5;
const MOVE_ANIMATION_MS = 180;

const prefersReducedMotion = (): boolean => {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * The images of a post in the order they will be shown. An image is moved by dragging it onto the place of another
 * one (mouse and pen) or with its arrow buttons (touch and keyboard).
 */
const PostImagesInput: SFC<PostImagesInputProps> = ({
  canAdd = true,
  className,
  disabled = false,
  failedImageKey = null,
  images,
  onAdd,
  onAddClick,
  onMove,
  onRemove,
  uploadedImageKeys = [],
  uploadProgress,
}) => {
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const focusAfterMoveRef = useRef<{direction: 'earlier' | 'later'; key: string} | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const positionsRef = useRef(new Map<string, Position>());
  const tileRefs = useRef(new Map<string, HTMLDivElement>());

  const order = images.map(({key}) => key).join();

  // Images slide to their new places instead of jumping, and a moved image keeps the keyboard focus
  useLayoutEffect(() => {
    const positions = new Map<string, Position>();

    tileRefs.current.forEach((tile, key) => {
      // Measured in the grid, so neither a running animation nor scrolling changes the result
      const position = {left: tile.offsetLeft, top: tile.offsetTop};
      const previous = positionsRef.current.get(key);
      positions.set(key, position);

      if (!previous || typeof tile.animate !== 'function' || prefersReducedMotion()) return;

      const deltaX = previous.left - position.left;
      const deltaY = previous.top - position.top;
      if (!deltaX && !deltaY) return;

      tile.animate([{transform: `translate(${deltaX}px, ${deltaY}px)`}, {transform: 'none'}], {
        duration: MOVE_ANIMATION_MS,
        easing: 'ease-out',
      });
    });

    positionsRef.current = positions;

    const focusAfterMove = focusAfterMoveRef.current;
    focusAfterMoveRef.current = null;
    if (!focusAfterMove) return;

    const tile = tileRefs.current.get(focusAfterMove.key);
    const buttons = Array.from(tile?.querySelectorAll<HTMLButtonElement>('[data-move]:not(:disabled)') || []);
    const sameDirection = buttons.find((button) => button.dataset.move === focusAfterMove.direction);
    (sameDirection || buttons[0])?.focus();
  }, [order]);

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDraggedKey(null);
  };

  // The image whose place in the grid the pointer is over. Places are used, not what is drawn, because an image that
  // is sliding away is still drawn under the pointer for a moment.
  const getKeyAt = (clientX: number, clientY: number): string | null => {
    const grid = gridRef.current;
    if (!grid) return null;

    const gridRect = grid.getBoundingClientRect();
    const x = clientX - gridRect.left;
    const y = clientY - gridRect.top;

    for (const [key, tile] of tileRefs.current) {
      const isInside =
        x >= tile.offsetLeft &&
        x <= tile.offsetLeft + tile.offsetWidth &&
        y >= tile.offsetTop &&
        y <= tile.offsetTop + tile.offsetHeight;
      if (isInside) return key;
    }

    return null;
  };

  const handleAddClick = () => {
    if (onAddClick) onAddClick();
    else fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    onAdd?.(Array.from(event.target.files || []));
    // Lets the same file be picked again after its image was removed
    event.target.value = '';
  };

  const handleMoveClick = (key: string, index: number, direction: 'earlier' | 'later') => {
    focusAfterMoveRef.current = {direction, key};
    onMove(key, direction === 'earlier' ? index - 1 : index + 1);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>, key: string) => {
    // Touch scrolls the form, so on touch screens an image is moved with its arrow buttons
    if (disabled || images.length < 2 || event.button !== 0 || event.pointerType === 'touch') return;
    if ((event.target as HTMLElement).closest('button')) return;

    dragRef.current = {isActive: false, key, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY};
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (!drag.isActive) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_THRESHOLD) return;
      drag.isActive = true;
      setDraggedKey(drag.key);
    }

    const targetKey = getKeyAt(event.clientX, event.clientY);
    if (!targetKey || targetKey === drag.key) return;

    onMove(
      drag.key,
      images.findIndex((image) => image.key === targetKey),
    );
  };

  const renderState = (image: PostImageDraft) => {
    if (uploadProgress?.key === image.key) {
      return (
        <S.State>
          <Loader size={22} />
        </S.State>
      );
    }

    if (image.key === failedImageKey) {
      return (
        <S.StateBadge $tone="error" title="This image could not be uploaded">
          <TriangleAlert aria-hidden size={14} strokeWidth={2.5} />
        </S.StateBadge>
      );
    }

    // While the form is being submitted, a check marks the images that are done
    if (uploadProgress && (image.id !== undefined || uploadedImageKeys.includes(image.key))) {
      return (
        <S.StateBadge $tone="success">
          <Check aria-hidden size={14} strokeWidth={3} />
        </S.StateBadge>
      );
    }

    return null;
  };

  const renderStatus = () => {
    if (uploadProgress) return `Uploading image ${uploadProgress.current} of ${uploadProgress.total}...`;
    if (images.length) return `${images.length} of ${MAX_POST_IMAGES} images`;
    return null;
  };

  if (!images.length && !onAdd) return null;

  if (!images.length) {
    return (
      <S.Container className={className}>
        <S.AddButton disabled={disabled} onClick={handleAddClick} type="button">
          <S.AddButtonIcon path={mdiImagePlus} size={0.75} />
          Add images
        </S.AddButton>
        <S.FileInput accept="image/*" multiple onChange={handleFileChange} ref={fileInputRef} type="file" />
      </S.Container>
    );
  }

  return (
    <S.Container className={className}>
      <S.Grid $isDragging={draggedKey !== null} ref={gridRef}>
        {images.map((image, index) => {
          const position = index + 1;

          return (
            <S.Tile
              $isDraggable={!disabled && images.length > 1}
              $isDragged={image.key === draggedKey}
              $isFailed={image.key === failedImageKey}
              key={image.key}
              onLostPointerCapture={endDrag}
              onPointerCancel={endDrag}
              onPointerDown={(event) => handlePointerDown(event, image.key)}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              ref={(element) => {
                if (element) tileRefs.current.set(image.key, element);
                else tileRefs.current.delete(image.key);
              }}
            >
              <S.Image alt={`Image ${position}`} draggable={false} src={image.url} />
              {images.length > 1 ? <S.Position aria-hidden>{position}</S.Position> : null}
              {renderState(image)}
              <S.RemoveButton
                aria-label={`Remove image ${position}`}
                disabled={disabled}
                onClick={() => onRemove(image.key)}
                title="Remove"
                type="button"
              >
                <X aria-hidden size={14} strokeWidth={2.5} />
              </S.RemoveButton>
              {images.length > 1 ? (
                <S.MoveButtons>
                  <S.MoveButton
                    aria-label={`Move image ${position} earlier`}
                    data-move="earlier"
                    disabled={disabled || index === 0}
                    onClick={() => handleMoveClick(image.key, index, 'earlier')}
                    title="Move earlier"
                    type="button"
                  >
                    <ChevronLeft aria-hidden size={16} strokeWidth={2.5} />
                  </S.MoveButton>
                  <S.MoveButton
                    aria-label={`Move image ${position} later`}
                    data-move="later"
                    disabled={disabled || index === images.length - 1}
                    onClick={() => handleMoveClick(image.key, index, 'later')}
                    title="Move later"
                    type="button"
                  >
                    <ChevronRight aria-hidden size={16} strokeWidth={2.5} />
                  </S.MoveButton>
                </S.MoveButtons>
              ) : null}
            </S.Tile>
          );
        })}
        {canAdd && images.length < MAX_POST_IMAGES ? (
          <S.AddTile aria-label="Add images" disabled={disabled} onClick={handleAddClick} type="button">
            <Plus aria-hidden size={22} strokeWidth={2} />
            <span>Add</span>
          </S.AddTile>
        ) : null}
      </S.Grid>
      {onAdd ? (
        <>
          <S.Status aria-live="polite">{renderStatus()}</S.Status>
          <S.FileInput accept="image/*" multiple onChange={handleFileChange} ref={fileInputRef} type="file" />
        </>
      ) : null}
    </S.Container>
  );
};

export default PostImagesInput;
