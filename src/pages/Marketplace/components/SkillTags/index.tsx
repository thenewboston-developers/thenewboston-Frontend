import {SFC} from 'types';

import * as S from './Styles';

export interface SkillTagsProps {
  skills: string[];
}

const SkillTags: SFC<SkillTagsProps> = ({className, skills}) => {
  if (!skills.length) return null;

  return (
    <S.List aria-label="Skills" className={className}>
      {skills.map((skill) => (
        <S.Tag key={skill}>{skill}</S.Tag>
      ))}
    </S.List>
  );
};

export default SkillTags;
