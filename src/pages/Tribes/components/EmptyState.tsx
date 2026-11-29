import {ReactNode} from 'react';

import EmptyScene, {EmptySceneName} from '../art/EmptyScene';
import * as S from '../Styles';

// What a panel shows while it has nothing to list: a small scene, a headline, and a line about what comes next
const EmptyState = ({
  children,
  dark,
  scene,
  title,
}: {
  children?: ReactNode;
  dark?: boolean;
  scene: EmptySceneName;
  title: string;
}) => (
  <S.EmptyScene $dark={dark}>
    <EmptyScene dark={dark} scene={scene} />
    <strong>{title}</strong>
    {children && <p>{children}</p>}
  </S.EmptyScene>
);

export default EmptyState;
