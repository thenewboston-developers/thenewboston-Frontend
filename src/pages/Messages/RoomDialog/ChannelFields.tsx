import {useEffect, useId, useRef, useState} from 'react';

import {ChannelChanges} from 'api/rooms';
import {Room} from 'types/rooms';

import ChannelAvatar from '../ChannelAvatar';
import {Textarea} from '../RoomModeration/Styles';
import {Emblem} from '../RoomThread/Styles';

import * as S from './Styles';

const DESCRIPTION_LIMIT = 500;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface Props {
  avatarError: string;
  disabled: boolean;
  draft: ChannelChanges;
  onChange(draft: ChannelChanges): void;
  room?: Room;
}

export const getAvatarError = (file?: File | null) => {
  if (!file) return '';
  if (!file.size || !IMAGE_TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP image.';
  if (file.size > 10 * 1024 * 1024) return 'Choose an image no larger than 10 MB.';
  return '';
};

const ChannelFields = ({avatarError, disabled, draft, onChange, room}: Props) => {
  const [preview, setPreview] = useState('');
  const description = draft.description ?? room?.description ?? '';
  const descriptionId = useId();
  const input = useRef<HTMLInputElement>(null);
  const source = draft.avatar === undefined || avatarError ? room?.avatar : preview;

  useEffect(() => {
    if (!draft.avatar || avatarError) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(draft.avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarError, draft.avatar]);

  return (
    <>
      <S.Section>
        <S.Label>Channel image</S.Label>
        <S.ImageRow>
          <Emblem>
            <ChannelAvatar size={40} src={source} />
          </Emblem>
          <S.ImageControls>
            <input
              accept={IMAGE_TYPES.join(',')}
              aria-label="Channel image"
              disabled={disabled}
              hidden
              onChange={({target}) => {
                const file = target.files?.[0];
                target.value = '';
                if (file) onChange({...draft, avatar: file});
              }}
              ref={input}
              type="file"
            />
            <S.TextButton disabled={disabled} onClick={() => input.current?.click()} type="button">
              {source ? 'Change image' : 'Add image'}
            </S.TextButton>
            {avatarError ? (
              <S.TextButton disabled={disabled} onClick={() => onChange({...draft, avatar: undefined})} type="button">
                Discard file
              </S.TextButton>
            ) : (
              source && (
                <S.Remove disabled={disabled} onClick={() => onChange({...draft, avatar: null})} type="button">
                  Remove image
                </S.Remove>
              )
            )}
            <S.Description>JPEG, PNG or WebP up to 10 MB</S.Description>
          </S.ImageControls>
        </S.ImageRow>
        {avatarError && <S.Error role="alert">{avatarError}</S.Error>}
      </S.Section>
      <S.Section>
        <S.Label as="label" htmlFor={descriptionId}>
          Description
          <S.Count>
            {description.length} / {DESCRIPTION_LIMIT}
          </S.Count>
        </S.Label>
        <Textarea
          aria-label="Channel description"
          disabled={disabled}
          id={descriptionId}
          maxLength={DESCRIPTION_LIMIT}
          onChange={({target}) => onChange({...draft, description: target.value})}
          placeholder="What’s this channel for?"
          rows={3}
          value={description}
        />
      </S.Section>
    </>
  );
};

export default ChannelFields;
