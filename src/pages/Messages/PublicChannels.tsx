import {Hash} from 'lucide-react';

import {PATH_HOME} from 'constants/paths';
import {SFC} from 'types';
import {analyticsArea, analyticsTarget} from 'utils/analyticsAttributes';
import {getRoomPath} from 'utils/rooms';

import * as S from './Inbox/Styles';
import {Field} from './NewMessage/Styles';
import ChannelAvatar from './ChannelAvatar';
import {ChannelSearchInput, ChannelSearchStatus, useChannelSearch} from './ChannelSearch';

interface Props {
  activeRoomId: number | null;
  isGeneral: boolean;
}

const PublicChannels: SFC<Props> = ({activeRoomId, className, isGeneral}) => {
  const search = useChannelSearch();
  // #general lives at the home page and is not a room in the directory.
  const showGeneral = 'general'.includes(search.query);

  return (
    <S.Container {...analyticsArea('messages_inbox')} className={className}>
      <S.Header>
        <S.Title>Public channels</S.Title>
      </S.Header>
      <Field>
        <ChannelSearchInput search={search} />
      </Field>
      <S.List aria-label="Public channels" aria-live="polite" role="navigation">
        {showGeneral && (
          <S.Shortcut
            {...analyticsTarget('open_general')}
            $isActive={isGeneral}
            aria-current={isGeneral ? 'page' : undefined}
            to={PATH_HOME}
          >
            <Hash aria-hidden size={19} /> general
          </S.Shortcut>
        )}
        {search.channels.map(({avatar, id, name}) => (
          <S.Shortcut
            {...analyticsTarget('open_channel')}
            $isActive={id === activeRoomId}
            aria-current={id === activeRoomId ? 'page' : undefined}
            key={id}
            title={name}
            to={getRoomPath(id)}
          >
            <ChannelAvatar size={20} src={avatar} />
            <S.RoomName $isUnread={false}>{name}</S.RoomName>
          </S.Shortcut>
        ))}
        <ChannelSearchStatus search={search} showGeneral={showGeneral} />
      </S.List>
    </S.Container>
  );
};

export default PublicChannels;
