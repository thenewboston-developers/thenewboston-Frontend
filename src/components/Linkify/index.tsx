import {ReactNode} from 'react';
import ReactLinkify from 'react-linkify';

import {SFC} from 'types';

import * as S from './Styles';

interface CustomLinkifyProps {
  children: ReactNode;
}

// Turns the web addresses in its text into links that open in a new tab. A class name is given to each link, so a
// page can style them for the ground they are written on.
const Linkify: SFC<CustomLinkifyProps> = ({children, className}) => {
  const componentDecorator = (href: string, text: string, key: number) => (
    <S.Anchor className={className} href={href} key={key} rel="noopener noreferrer" target="_blank">
      {text}
    </S.Anchor>
  );

  return <ReactLinkify componentDecorator={componentDecorator}>{children}</ReactLinkify>;
};

export default Linkify;
