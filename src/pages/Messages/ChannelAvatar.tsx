import {useState} from 'react';
import {Hash} from 'lucide-react';
import styled from 'styled-components';

import {SFC} from 'types';

interface Props {
  size: number;
  src?: string | null;
}

const Image = styled.img`
  border-radius: 28%;
  flex-shrink: 0;
  object-fit: cover;
`;

// Always paired with the channel name. A failed image shouldn't hide a later replacement.
const ChannelAvatar: SFC<Props> = ({size, src}) => {
  const [failed, setFailed] = useState<string>();

  if (!src || src === failed) return <Hash aria-hidden size={Math.min(size, 22)} />;
  return <Image alt="" height={size} onError={() => setFailed(src)} src={src} width={size} />;
};

export default ChannelAvatar;
