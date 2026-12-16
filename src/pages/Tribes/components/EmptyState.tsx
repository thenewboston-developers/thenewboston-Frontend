import {ReactNode} from 'react';

import EmptyScene, {EmptySceneName} from '../art/EmptyScene';
import * as S from '../Styles';

// What a panel shows while it has nothing to list: a small scene, a headline, and a line about what comes next
const EmptyState = ({children, scene, title}: {children?: ReactNode; scene: EmptySceneName; title: string}) => (
  <S.EmptyScene>
    <EmptyScene scene={scene} />
    <strong>{title}</strong>
    {children && <p>{children}</p>}
  </S.EmptyScene>
);

export default EmptyState;
