import {Link} from 'react-router-dom';
import styled from 'styled-components';

import {breakpoints, colors, fonts} from 'styles';

import {
  captionStyle,
  contentWidthStyle,
  fieldControlStyle,
  linkButtonStyle,
  pageStyle,
  textButtonStyle,
  visuallyHiddenStyle,
} from '../mixins';

export const ActionLink = styled(Link)`
  ${linkButtonStyle};
`;

export const Container = styled.div`
  ${pageStyle};
`;

export const Content = styled.div`
  ${contentWidthStyle};
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

export const Control = styled.input`
  ${fieldControlStyle};
`;

export const Count = styled.p`
  color: ${colors.primary};
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: ${fonts.weight.semiBold};
  min-height: 1.5em;
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

export const Filters = styled.div`
  align-items: end;
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(220px, 2fr) repeat(4, minmax(140px, 1fr));

  @media (max-width: ${breakpoints.tablet}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Grid = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));

  &[aria-busy='true'] {
    opacity: 0.6;
  }

  @media (max-width: ${breakpoints.mini}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Label = styled.label`
  ${captionStyle};
`;

export const PaginationContainer = styled.div`
  display: flex;
  justify-content: center;
  padding-bottom: 8px;
`;

export const ResultsHeader = styled.div`
  align-items: center;
  display: flex;
  gap: 12px;
  justify-content: space-between;
`;

export const SearchField = styled.div`
  @media (max-width: ${breakpoints.tablet}) {
    grid-column: 1 / -1;
  }
`;

export const Select = styled.select`
  ${fieldControlStyle};
  cursor: pointer;
`;

export const TextButton = styled.button`
  ${textButtonStyle};
`;

export const VisuallyHidden = styled.span`
  ${visuallyHiddenStyle};
`;
