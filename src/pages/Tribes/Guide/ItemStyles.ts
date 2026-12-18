import styled, {css} from 'styled-components';

import {palette} from '../theme';

const card = css`
  background: ${palette.paper};
  border: 1px solid ${palette.line};
  border-radius: 16px;
  min-width: 0;
  padding: clamp(14px, 2.3vw, 26px);

  p {
    color: ${palette.muted};
    font-size: 13px;
  }
`;

const links = css`
  .item-links {
    display: grid;
    gap: 2px 10px;
    grid-template-columns: repeat(auto-fill, minmax(min(190px, 100%), 1fr));
    margin-top: 14px;
  }

  .item-link {
    align-items: center;
    border-radius: 8px;
    color: ${palette.forest};
    display: flex;
    font-weight: 650;
    gap: 9px;
    line-height: 1.3;
    min-height: 44px;
    overflow-wrap: anywhere;
    padding: 6px 8px;
    text-decoration: none;

    &:hover {
      background: ${palette.sand};
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    b {
      color: ${palette.text};
      font-variant-numeric: tabular-nums;
      margin-left: auto;
      white-space: nowrap;
    }
  }
`;

export const Finder = styled.section`
  ${card}
  ${links}
  margin-top: -14px;
  outline: none;

  && .find-items {
    align-items: center;
    display: grid;
    gap: 12px;
    grid-template-columns: 1fr minmax(200px, 32%) auto;

    h2 {
      font-size: 26px;
      margin-bottom: 4px;
    }

    label {
      position: relative;
    }

    label > svg {
      left: 12px;
      pointer-events: none;
      position: absolute;
      top: 13px;
    }

    label input[type='search'] {
      padding-left: 36px;
    }

    @media (max-width: 760px) {
      grid-template-columns: minmax(0, 1fr) auto;

      > div {
        grid-column: 1 / -1;
      }
    }
  }

  .item-links {
    max-height: 350px;
    overflow-y: auto;
    padding: 6px;
  }

  > p {
    margin-top: 12px;
  }
`;

export const ItemDetails = styled.section`
  ${links}
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr);
  outline: none;
  scroll-margin-top: 190px;

  header {
    align-items: center;
    background: ${palette.pine};
    border-radius: 18px;
    color: ${palette.paper};
    display: flex;
    gap: clamp(14px, 2.5vw, 28px);
    padding: clamp(16px, 3vw, 32px);
  }

  h2 {
    margin: 4px 0 8px;
    overflow-wrap: anywhere;
  }

  .back-link,
  .totals-link,
  .recipe-facts span,
  .terrain {
    align-items: center;
    display: inline-flex;
    gap: 7px;
  }

  .back-link,
  .totals-link {
    color: ${palette.forest};
    font-weight: 650;
    min-height: 40px;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  .item-nav {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
  }

  @media (min-width: 801px) {
    .totals-link {
      display: none;
    }
  }

  .item-art {
    background: ${palette.paper};
    border-radius: 50%;
    display: grid;
    flex-shrink: 0;
    padding: 12px;

    @media (max-width: 480px) {
      padding: 8px;

      svg {
        height: 42px;
        width: 42px;
      }
    }
  }

  .item-card {
    ${card}

    > p,
    .terrain {
      margin: 8px 0;
    }
  }

  .recipe-facts {
    color: #d4e0d8;
    display: flex;
    flex-wrap: wrap;
    font-size: 13px;
    gap: 4px 18px;
  }

  .recipe-layout {
    align-items: start;
    display: grid;
    gap: 16px;
    grid-template-columns: minmax(0, 2fr) minmax(270px, 1fr);

    @media (max-width: 800px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .summary {
    display: grid;
    gap: 16px;

    .item-link + .item-link {
      border-top: 1px solid ${palette.lineSoft};
    }
  }

  .branches,
  .branches ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .branches {
    --indent: clamp(13px, 2.4vw, 32px);
    margin-top: 10px;

    ul {
      margin-left: var(--indent);
    }

    li {
      padding: 3px 0;
      position: relative;
    }

    ul > li::before,
    ul > li::after {
      border-left: 1.5px solid #b4c4b4;
      content: '';
      left: calc(var(--indent) * -0.5);
      position: absolute;
    }

    ul > li::before {
      border-bottom: 1.5px solid #b4c4b4;
      border-radius: 0 0 0 6px;
      height: 26px;
      top: 0;
      width: calc(var(--indent) * 0.5);
    }

    ul > li:not(:last-child)::after {
      bottom: 0;
      top: 26px;
    }
  }

  .ingredient {
    align-items: center;
    background: ${palette.white};
    border: 1px solid ${palette.lineSoft};
    border-radius: 10px;
    display: flex;

    button {
      align-items: center;
      background: transparent;
      border: 0;
      color: ${palette.moss};
      display: flex;
      justify-content: center;
      min-height: 44px;
      padding: 0;
      width: 34px;

      &:hover {
        color: ${palette.goldDeep};
      }

      &[aria-expanded='false'] svg {
        transform: rotate(-90deg);
      }
    }

    .item-link {
      flex: 1;
      min-width: 0;
    }

    small {
      color: ${palette.muted};
      font-size: 12px;
      padding: 0 12px;
    }

    @media (max-width: 600px) {
      flex-wrap: wrap;

      small {
        flex-basis: 100%;
        padding: 0 10px 6px 42px;
      }
    }
  }
`;
