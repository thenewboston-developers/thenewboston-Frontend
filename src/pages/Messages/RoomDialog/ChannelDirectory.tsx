import {Check} from 'lucide-react';

import Button from 'components/Button';
import {SFC} from 'types';
import {Room} from 'types/rooms';

import ChannelAvatar from '../ChannelAvatar';
import {ChannelSearchInput, ChannelSearchStatus, useChannelSearch} from '../ChannelSearch';

import * as S from './Styles';

interface Props {
  onClose(): void;
  onCreateChannel(): void;
  onSelect(room: Room): void;
}

const ChannelDirectory: SFC<Props> = ({onClose, onCreateChannel, onSelect}) => {
  const search = useChannelSearch();

  return (
    <S.Modal className="ph-no-capture" close={onClose} header="Browse channels">
      <S.Body data-private="">
        <S.Description>Anyone can read public channels. Join to send messages.</S.Description>
        <S.Field>
          <ChannelSearchInput search={search} />
        </S.Field>
        <S.List aria-live="polite">
          {search.channels.map((channel) => (
            <S.Result
              aria-label={`Open #${channel.name}`}
              key={channel.id}
              onClick={() => onSelect(channel)}
              type="button"
            >
              <ChannelAvatar size={20} src={channel.avatar} />
              <S.Name title={channel.name}>{channel.name}</S.Name>
              <S.Count>
                {channel.member_count.toLocaleString()} {channel.member_count === 1 ? 'member' : 'members'}
              </S.Count>
              {channel.is_member && <Check aria-label="Joined" role="img" size={16} />}
            </S.Result>
          ))}
          <ChannelSearchStatus search={search} />
        </S.List>
        <S.Actions>
          <Button onClick={onCreateChannel} text="Create channel" />
        </S.Actions>
      </S.Body>
    </S.Modal>
  );
};

export default ChannelDirectory;
