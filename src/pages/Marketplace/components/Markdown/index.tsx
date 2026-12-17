import ReactMarkdown, {Components} from 'react-markdown';
import remarkGfm from 'remark-gfm';

import {SFC} from 'types';

import * as S from './Styles';

export interface MarkdownProps {
  children: string;
}

// Members write bounties, proposals and submissions. Raw HTML is dropped, links open outside the site without passing
// it on, and images become links so the page never loads an address a member chose.
const COMPONENTS: Components = {
  a: ({children, href}) => (
    <a href={href} rel="noopener noreferrer nofollow" target="_blank">
      {children}
    </a>
  ),
  img: ({alt, src}) =>
    typeof src === 'string' && src ? (
      <a href={src} rel="noopener noreferrer nofollow" target="_blank">
        {alt || 'Image link'}
      </a>
    ) : (
      <span>{alt}</span>
    ),
};

const Markdown: SFC<MarkdownProps> = ({children, className}) => {
  return (
    <S.Container className={className}>
      <ReactMarkdown components={COMPONENTS} remarkPlugins={[remarkGfm]} skipHtml>
        {children}
      </ReactMarkdown>
    </S.Container>
  );
};

export default Markdown;
