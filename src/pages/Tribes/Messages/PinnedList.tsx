import {KeyboardEvent, useEffect, useRef} from 'react';
import {PinOff} from 'lucide-react';

import {TribesMessage} from 'types/tribes';

import {date} from '../common';

import * as S from './Styles';

export interface PinnedListProps {
  busy: boolean;
  // False once the tournament has ended: the pins are then part of the record
  canUnpin: boolean;
  id: string;
  onClose: () => void;
  onJump: (id: number) => void;
  onUnpin: (id: number) => void;
  pins: TribesMessage[];
}

// What a message says in one line: its words, or its pictures when it has no words
export const messagePreview = (message: TribesMessage) => {
  const pictures = message.images?.length ?? 0;
  if (message.text) return message.text;
  if (!pictures) return '';
  return pictures === 1 ? 'A picture' : `${pictures} pictures`;
};

// The pinned messages of the open conversation, the latest pin first. Each leads to its message.
const PinnedList = ({busy, canUnpin, id, onClose, onJump, onUnpin, pins}: PinnedListProps) => {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>('button')?.focus();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  };

  return (
    <S.PinnedList aria-label="Pinned messages" data-pins id={id} onKeyDown={handleKeyDown} ref={list}>
      {pins.map((message) => (
        <S.PinnedItem key={message.id}>
          <S.PinnedJump onClick={() => onJump(message.id)} title="Go to this message" type="button">
            <strong>
              {message.username}
              <small>{date(message.created_at)}</small>
            </strong>
            <span>{messagePreview(message)}</span>
            <em>Pinned by {message.pinned?.username}</em>
          </S.PinnedJump>
          {!!message.images?.[0]?.image && <img alt="" src={message.images[0].image} />}
          {canUnpin && (
            <S.ToolButton
              aria-label={`Unpin the message from ${message.username}`}
              disabled={busy}
              onClick={() => onUnpin(message.id)}
              title="Unpin"
              type="button"
            >
              <PinOff size={14} />
            </S.ToolButton>
          )}
        </S.PinnedItem>
      ))}
    </S.PinnedList>
  );
};

export default PinnedList;
