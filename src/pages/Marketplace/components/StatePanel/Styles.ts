import styled from 'styled-components';

import {cardStyle, colors, fonts} from 'styles';

import {visuallyHiddenStyle} from '../../mixins';

export const Action = styled.div`
  margin-top: 20px;
`;

export const Container = styled.div`
  ${cardStyle};
  align-items: center;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 200px;
  padding: 48px 24px;
  text-align: center;
`;

export const Description = styled.p`
  color: ${colors.secondary};
  font-size: 14px;
  line-height: 1.6;
  max-width: 440px;
`;

export const Title = styled.h2`
  color: ${colors.primary};
  font-size: 17px;
  font-weight: ${fonts.weight.semiBold};
  letter-spacing: -0.01em;
  margin-bottom: 6px;
`;

export const VisuallyHidden = styled.span`
  ${visuallyHiddenStyle};
`;
