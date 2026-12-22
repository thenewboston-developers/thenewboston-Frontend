import {useState} from 'react';
import {mdiReddit, mdiWhatsapp} from '@mdi/js';
import Icon from '@mdi/react';
import {Check, Copy, Send, Share2} from 'lucide-react';

import xIcon from 'components/SocialLinks/assets/x.svg';

import * as S from './Styles';

interface Props {
  onFeed?: () => void;
  text: string;
  title: string;
  url: string;
}

// Never put a one-use invitation in an outbound link for automatic click tracking to collect.
const shareOn = (base: string, fields: Record<string, string>) => {
  window.open(`${base}?${new URLSearchParams(fields)}`, '_blank', 'noopener,noreferrer');
};

const ShareActions = ({onFeed, text, title, url}: Props) => {
  const [status, setStatus] = useState<'copied' | 'manual' | 'failed' | null>(null);
  const copyLabel = onFeed ? 'Copy result' : 'Copy link';
  const message = `${text}\n${url}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(onFeed ? message : url);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  };

  const handleShare = async () => {
    setStatus(null);
    try {
      await navigator.share({text, title, url});
    } catch (error) {
      if ((error as Error)?.name !== 'AbortError') setStatus('failed');
    }
  };

  return (
    <S.Actions className="ph-no-capture" data-private="">
      {onFeed && (
        <S.Feed onClick={onFeed} type="button">
          <Send aria-hidden size={17} />
          Share to thenewboston feed
        </S.Feed>
      )}
      <S.Action onClick={handleCopy} type="button">
        {status === 'copied' ? <Check aria-hidden size={17} /> : <Copy aria-hidden size={17} />}
        <span aria-live="polite">{status === 'copied' ? 'Copied!' : copyLabel}</span>
      </S.Action>
      {typeof navigator.share === 'function' && (
        <S.Action onClick={handleShare} type="button">
          <Share2 aria-hidden size={17} />
          More apps
        </S.Action>
      )}
      <S.Action onClick={() => shareOn('https://wa.me/', {text: message})} type="button">
        <Icon aria-hidden color="#118049" path={mdiWhatsapp} size="20px" />
        WhatsApp
      </S.Action>
      <S.Action onClick={() => shareOn('https://twitter.com/intent/tweet', {text, url})} type="button">
        <img alt="" height="16" src={xIcon} width="16" />
        Post on X
      </S.Action>
      {onFeed && (
        <S.Action onClick={() => shareOn('https://www.reddit.com/submit', {title: text, url})} type="button">
          <Icon aria-hidden color="#d84212" path={mdiReddit} size="20px" />
          Reddit
        </S.Action>
      )}
      {status === 'manual' && (
        <S.Fallback>
          Select and copy the text below.
          <textarea onFocus={(event) => event.target.select()} readOnly rows={3} value={onFeed ? message : url} />
        </S.Fallback>
      )}
      {status === 'failed' && <S.Note role="alert">Couldn’t open sharing. Try copying instead.</S.Note>}
    </S.Actions>
  );
};

export default ShareActions;
