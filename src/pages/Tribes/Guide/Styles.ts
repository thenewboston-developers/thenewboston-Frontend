// The look of the player handbook: one styled wrapper whose class names lay out every chapter

import styled from 'styled-components';

import {fonts, palette} from '../theme';

export const FieldGuide = styled.article`
  color: ${palette.text};
  display: flex;
  flex-direction: column;
  font-size: 14px;
  gap: 38px;
  line-height: 1.6;
  min-width: 0;

  * {
    box-sizing: border-box;
  }

  h2,
  h3,
  p {
    margin: 0;
  }

  h2,
  h3 {
    color: inherit;
    font-family: ${fonts.display};
    font-weight: 600;
  }

  h2 {
    font-size: clamp(27px, 3vw, 38px);
    letter-spacing: -0.035em;
    line-height: 1.16;
  }

  h3 {
    font-size: 25px;
    letter-spacing: -0.025em;
    line-height: 1.2;
  }

  a,
  button,
  input,
  summary {
    -webkit-tap-highlight-color: transparent;
  }

  a:focus-visible,
  button:focus-visible,
  input:focus-visible,
  summary:focus-visible {
    outline: 3px solid ${palette.gold};
    outline-offset: 4px;
  }

  button {
    cursor: pointer;
    font: inherit;
  }

  section[id] {
    scroll-margin-top: 78px;
  }

  .eyebrow {
    align-items: center;
    color: #84704a;
    display: inline-flex;
    font-size: 10px;
    font-weight: 750;
    gap: 7px;
    letter-spacing: 0.12em;
    line-height: 1.4;
    text-transform: uppercase;
  }

  .eyebrow.light {
    color: ${palette.goldBright};
  }

  .guide-hero {
    background: ${palette.pine};
    border: 1px solid #244b3c;
    border-radius: 22px;
    display: grid;
    grid-template-columns: 0.95fr 1.05fr;
    isolation: isolate;
    min-height: 350px;
    overflow: hidden;
  }

  .hero-copy {
    color: ${palette.paper};
    padding: clamp(26px, 4vw, 45px);
    position: relative;
    z-index: 1;
  }

  .hero-copy h2 {
    font-size: clamp(36px, 4.5vw, 58px);
    letter-spacing: -0.04em;
    line-height: 1.03;
    margin: 20px 0 17px;
  }

  .hero-copy h2 em {
    color: ${palette.goldBright};
    font-weight: 500;
  }

  .hero-copy > p {
    color: #ece8d9;
    font-size: 15px;
  }

  .hero-copy .hero-description {
    color: #bbcbbf;
    font-size: 14px;
    margin-top: 9px;
    max-width: 330px;
  }

  .hero-link {
    align-items: center;
    border-bottom: 1px solid #d5bd7466;
    color: ${palette.goldBright};
    display: inline-flex;
    font-size: 12px;
    font-weight: 650;
    gap: 12px;
    margin-top: 24px;
    min-height: 44px;
    padding-bottom: 6px;
    text-decoration: none;
  }

  .hero-art {
    min-height: 300px;
    position: relative;
  }

  .hero-art::after {
    background:
      linear-gradient(90deg, ${palette.pine}, transparent 30%), linear-gradient(0deg, #102d2380, transparent 50%);
    content: '';
    inset: 0;
    pointer-events: none;
    position: absolute;
  }

  .hero-art img {
    height: 100%;
    inset: 0;
    object-fit: cover;
    object-position: 57% center;
    position: absolute;
    width: 100%;
  }

  .art-caption {
    align-items: center;
    bottom: 21px;
    color: #fff5de;
    display: flex;
    font-size: 12px;
    gap: 6px;
    left: 26px;
    letter-spacing: 0.02em;
    position: absolute;
    z-index: 1;
  }

  .chapter-nav {
    align-items: center;
    border-bottom: 1px solid ${palette.line};
    display: flex;
    flex-wrap: wrap;
    gap: 8px 18px;
    margin-top: -18px;
    padding: 0 4px 18px;
  }

  .chapter-nav > span {
    color: ${palette.muted};
    font-size: 12px;
    margin-right: auto;
  }

  .chapter-nav a {
    align-items: center;
    color: ${palette.text};
    display: inline-flex;
    font-size: 13px;
    font-weight: 650;
    gap: 6px;
    min-height: 44px;
    padding: 8px 4px;
    text-decoration: none;
  }

  .chapter-nav a:hover {
    color: ${palette.goldDeep};
  }

  .chapter-nav small {
    color: #a38b5e;
    font-size: 12px;
  }

  .section-label {
    margin-bottom: 20px;
  }

  .section-label h2 {
    font-size: 27px;
    margin-top: 6px;
  }

  .section-label p {
    color: ${palette.muted};
    font-size: 14px;
    margin-top: 6px;
  }

  .first-steps {
    background: #f3eee0;
    border: 1px solid ${palette.line};
    border-radius: 16px;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    list-style: none;
    margin: 0;
    overflow: hidden;
    padding: 0;
  }

  .first-steps li {
    padding: 23px 20px;
    position: relative;
  }

  .first-steps li + li {
    border-left: 1px solid #e4dcc8;
  }

  .first-steps li > svg {
    color: ${palette.moss};
    height: 32px;
    margin-bottom: 14px;
  }

  .first-steps h3 {
    font-family: inherit;
    font-size: 14px;
    font-weight: 750;
    letter-spacing: -0.01em;
    margin-bottom: 8px;
  }

  .first-steps p {
    color: #657063;
    font-size: 14px;
    line-height: 1.65;
  }

  .step-number {
    color: #b6aa8d;
    font-family: ${fonts.display};
    font-size: 28px;
    position: absolute;
    right: 19px;
    top: 15px;
  }

  .guide-chapter {
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-width: 0;
  }

  .chapter-heading {
    align-items: flex-start;
    display: flex;
    gap: 16px;
  }

  .chapter-heading p {
    color: ${palette.muted};
    font-size: 14px;
    margin-top: 8px;
  }

  .chapter-number {
    align-items: center;
    background: ${palette.goldWash};
    border: 1px solid #e9dab8;
    border-radius: 50%;
    color: ${palette.goldDeep};
    display: inline-flex;
    flex: 0 0 37px;
    font-family: ${fonts.display};
    font-size: 18px;
    height: 37px;
    justify-content: center;
    margin-top: 2px;
  }

  .two-column {
    display: grid;
    gap: 18px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .diagram-card {
    background: #fffdf8;
    border: 1px solid ${palette.line};
    border-radius: 17px;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    padding: 25px;
  }

  .diagram-card > h3 {
    margin: 9px 0 23px;
  }

  .diagram-card > .guide-detail {
    margin-top: 22px;
  }

  .diagram-card > .guide-detail + .guide-detail {
    margin-top: 10px;
  }

  .harvest-card {
    background: #f3f5eb;
  }

  .harvest-flow {
    align-items: start;
    display: grid;
    gap: 4px;
    grid-template-columns: 1fr 16px 1fr 16px 1fr;
    margin: 10px -6px 25px;
    text-align: center;
  }

  .harvest-flow > div {
    align-items: center;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .harvest-flow strong {
    font-size: 12px;
    line-height: 1.3;
    margin-top: 12px;
  }

  .harvest-flow small {
    color: ${palette.muted};
    font-size: 12px;
    line-height: 1.4;
    margin-top: 4px;
    max-width: 110px;
  }

  .harvest-art {
    aspect-ratio: 2.5;
    border-radius: 10px;
    display: block;
    margin: -7px 0 20px;
    object-fit: cover;
    object-position: center;
    width: 100%;
  }

  .icon-disc {
    align-items: center;
    background: #e4ebd8;
    border: 1px solid #d7dfc8;
    border-radius: 50%;
    color: ${palette.moss};
    display: flex;
    height: 70px;
    justify-content: center;
    width: 70px;
  }

  .flow-arrow {
    color: #8d9d7f;
    margin-top: 26px;
  }

  .diagram-note {
    align-items: flex-start;
    background: #ffffff80;
    border: 1px solid #dedfcf;
    border-radius: 10px;
    display: flex;
    gap: 10px;
    padding: 13px;
  }

  .diagram-note > svg,
  .warning-note > svg {
    color: ${palette.moss};
    flex-shrink: 0;
    margin-top: 2px;
  }

  .diagram-note p,
  .warning-note p {
    color: #586454;
    font-size: 14px;
    line-height: 1.55;
  }

  .food-card {
    background: #fffaf0;
  }

  .meal-recipe {
    align-items: center;
    display: flex;
    gap: 26px;
    justify-content: center;
    margin-bottom: 12px;
  }

  .meal-recipe > div {
    align-items: center;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .meal-recipe strong {
    font-size: 14px;
  }

  .recipe-arrow {
    color: #997842;
  }

  .recipe-arrow span {
    font-size: 12px;
  }

  .small-copy {
    color: ${palette.muted};
    font-size: 14px;
    line-height: 1.55;
  }

  .food-card > .small-copy {
    text-align: center;
  }

  .food-calculator {
    background: #f7efd9;
    border: 1px solid #eadbb5;
    border-radius: 12px;
    margin: 22px 0 14px;
    padding: 17px;
  }

  .calculator-label {
    align-items: center;
    display: flex;
    font-size: 14px;
    font-weight: 650;
    justify-content: space-between;
  }

  .calculator-label strong {
    align-items: center;
    color: ${palette.goldDeep};
    display: flex;
    font-size: 18px;
    gap: 6px;
  }

  .food-calculator input {
    accent-color: ${palette.moss};
    cursor: pointer;
    display: block;
    margin: 14px 0 19px;
    width: 100%;
  }

  .calculator-result {
    align-items: baseline;
    display: flex;
    flex-wrap: wrap;
    gap: 5px 13px;
    justify-content: space-between;
  }

  .calculator-result > span {
    font-size: 14px;
  }

  .calculator-result strong {
    color: ${palette.forest};
    font-family: ${fonts.display};
    font-size: 34px;
    line-height: 1;
  }

  .calculator-result small {
    color: #78683f;
    font-size: 14px;
  }

  .food-calculator > p {
    color: #786b4e;
    font-size: 14px;
    margin-top: 10px;
  }

  .food-calculator .calculator-time {
    border-top: 1px solid #e6d6b1;
    padding-top: 10px;
  }

  .warning-note {
    align-items: flex-start;
    display: flex;
    gap: 10px;
  }

  .warning-note > svg {
    color: ${palette.goldDeep};
  }

  .guide-detail {
    background: #fffdf8;
    border: 1px solid ${palette.line};
    border-radius: 10px;
    min-width: 0;
  }

  .guide-detail summary {
    align-items: center;
    cursor: pointer;
    display: flex;
    font-size: 14px;
    font-weight: 700;
    gap: 15px;
    justify-content: space-between;
    list-style: none;
    padding: 15px 17px;
  }

  .guide-detail summary::-webkit-details-marker {
    display: none;
  }

  .guide-detail summary > svg {
    color: #8c927f;
    flex-shrink: 0;
  }

  .guide-detail[open] summary > svg {
    transform: rotate(180deg);
  }

  .guide-detail[open] summary {
    border-bottom: 1px solid ${palette.lineSoft};
  }

  .detail-content {
    color: #5c665c;
    font-size: 14px;
    padding: 17px;
  }

  .detail-content ul {
    display: grid;
    gap: 10px;
    margin: 0;
    padding-left: 17px;
  }

  .detail-content li::marker {
    color: ${palette.goldDeep};
  }

  .plot-canvas {
    min-width: 0;
  }

  .plot-composition {
    align-items: center;
    display: grid;
    gap: 16px;
    grid-template-columns: 1.6fr 1fr;
    margin: -8px -5px 15px;
  }

  .plot-diagram {
    display: block;
    height: auto;
    max-width: 280px;
    width: 100%;
  }

  .plot-legend {
    display: grid;
    gap: 17px;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .plot-legend li {
    display: grid;
    gap: 2px 7px;
    grid-template-columns: 11px 1fr;
  }

  .plot-legend i {
    border-radius: 2px;
    height: 10px;
    margin-top: 5px;
    width: 10px;
  }

  .plot-legend strong {
    font-size: 12px;
  }

  .plot-legend small {
    color: ${palette.muted};
    font-size: 12px;
    grid-column: 2;
    line-height: 1.4;
  }

  .plot-size {
    color: ${palette.muted};
    display: block;
    font-size: 12px;
    margin-bottom: 8px;
    text-align: center;
  }

  .legend-house {
    background: #e1b354;
  }

  .legend-farm {
    background: #5d8869;
  }

  .legend-mine {
    background: #687a80;
  }

  .legend-free {
    border: 1px dashed #a7772d;
  }

  .storage-tabs {
    background: #f0eddf;
    border: 1px solid ${palette.line};
    border-radius: 8px;
    display: flex;
    gap: 3px;
    margin: -4px 0 20px;
    padding: 3px;
  }

  .storage-tabs button {
    background: transparent;
    border: 0;
    border-radius: 5px;
    color: ${palette.muted};
    flex: 1;
    font-size: 12px;
    font-weight: 650;
    min-height: 44px;
    padding: 8px;
  }

  .storage-tabs button[aria-pressed='true'] {
    background: ${palette.forest};
    color: white;
  }

  .storage-title {
    align-items: center;
    display: flex;
    gap: 9px;
  }

  .storage-title > div {
    display: flex;
    flex: 1;
    flex-direction: column;
  }

  .storage-title strong {
    font-size: 14px;
  }

  .storage-title span {
    color: ${palette.muted};
    font-size: 12px;
  }

  .storage-title b {
    font-size: 19px;
    font-weight: 700;
    white-space: nowrap;
  }

  .storage-title b small {
    color: ${palette.muted};
    font-size: 12px;
    font-weight: 500;
  }

  .storage-meter {
    border-radius: 5px;
    display: flex;
    height: 27px;
    margin: 16px 0 12px;
    overflow: hidden;
  }

  .storage-meter span {
    border-right: 2px solid #fffdf8;
  }

  .storage-meter .meter-available {
    width: 56%;
  }

  .storage-meter .meter-reserved {
    width: 24%;
  }

  .storage-meter .meter-listed {
    width: 12%;
  }

  .storage-meter .meter-free {
    width: 8%;
  }

  .meter-available {
    background: #547f66;
  }

  .meter-reserved {
    background: repeating-linear-gradient(135deg, #b5c4a9, #b5c4a9 4px, #c7d2bc 4px, #c7d2bc 8px);
  }

  .meter-listed {
    background: #d7b465;
  }

  .meter-free {
    background: #ede9dc;
  }

  .storage-key {
    display: grid;
    gap: 7px 12px;
    grid-template-columns: 1fr 1fr;
    margin-bottom: 20px;
  }

  .storage-key span {
    align-items: center;
    color: #657063;
    display: flex;
    font-size: 12px;
    gap: 6px;
  }

  .storage-key i {
    border-radius: 2px;
    flex-shrink: 0;
    height: 9px;
    width: 9px;
  }

  .food-store-note,
  .town-note {
    align-items: center;
    display: flex;
    gap: 11px;
    margin-top: 17px;
  }

  .food-store-note > svg,
  .town-note > svg {
    flex-shrink: 0;
  }

  .food-store-note p,
  .town-note p {
    color: ${palette.muted};
    font-size: 14px;
    line-height: 1.6;
  }

  .food-store-note strong,
  .town-note strong {
    color: ${palette.text};
    display: block;
  }

  .citizen-board {
    background: #f3efe2;
    border: 1px solid ${palette.line};
    border-radius: 17px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    overflow: hidden;
  }

  .election-story {
    padding: 29px;
  }

  .election-story h3 {
    font-size: 29px;
    margin: 10px 0 28px;
  }

  .election-timeline {
    display: flex;
    flex-direction: column;
    gap: 23px;
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .election-timeline li {
    align-items: flex-start;
    display: flex;
    gap: 15px;
    position: relative;
  }

  .election-timeline li:not(:last-child)::after {
    background: #d6d6bf;
    content: '';
    height: calc(100% - 12px);
    left: 19px;
    position: absolute;
    top: 41px;
    width: 1px;
  }

  .election-timeline li > span {
    align-items: center;
    background: #fffdf5;
    border: 1px solid #dcd7bf;
    border-radius: 50%;
    color: ${palette.moss};
    display: flex;
    flex-shrink: 0;
    height: 39px;
    justify-content: center;
    width: 39px;
  }

  .election-timeline strong {
    font-size: 14px;
  }

  .election-timeline p {
    color: ${palette.muted};
    font-size: 14px;
    margin-top: 3px;
    max-width: 235px;
  }

  .citizen-facts {
    background: #faf7ee;
    border-left: 1px solid ${palette.line};
    display: grid;
  }

  .citizen-facts article {
    padding: 25px 29px;
    position: relative;
  }

  .citizen-facts article + article {
    border-top: 1px solid ${palette.line};
  }

  .citizen-facts h3 {
    font-size: 25px;
    margin: 8px 0 12px;
  }

  .citizen-facts p {
    color: ${palette.muted};
    font-size: 14px;
    margin-top: 12px;
    max-width: 300px;
  }

  .fact-icon {
    color: #b6aa8d;
    position: absolute;
    right: 25px;
    top: 25px;
  }

  .house-citizen {
    align-items: center;
    color: #678b68;
    display: flex;
    font-size: 18px;
    font-weight: 700;
    gap: 10px;
  }

  .immigration-formula {
    align-items: center;
    display: flex;
    gap: 16px;
    margin-top: 6px;
  }

  .immigration-formula strong {
    color: ${palette.forest};
    font-family: ${fonts.display};
    font-size: 47px;
    line-height: 1.2;
  }

  .immigration-formula span {
    color: #827453;
    font-size: 12px;
    line-height: 1.45;
  }

  .compact-details {
    align-items: start;
  }

  .battle-board {
    background: ${palette.pine};
    border: 1px solid #244b3c;
    border-radius: 17px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    overflow: hidden;
  }

  .battle-intro {
    color: ${palette.paper};
    padding: 29px;
  }

  .battle-intro h3 {
    font-size: 35px;
    margin: 14px 0;
  }

  .battle-intro h3 em {
    color: ${palette.goldBright};
    font-size: 30px;
    font-weight: 500;
  }

  .battle-intro > p {
    color: #bdcdbf;
    font-size: 14px;
    max-width: 300px;
  }

  .battle-art {
    aspect-ratio: 2.6;
    border-radius: 9px;
    display: block;
    height: auto;
    margin-top: 19px;
    object-fit: cover;
    width: 100%;
  }

  .battle-path {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 16px;
  }

  .battle-path span {
    align-items: center;
    color: #e9e1c7;
    display: flex;
    font-size: 12px;
    gap: 8px;
  }

  .battle-path > svg {
    color: #92a887;
    flex-shrink: 0;
  }

  .battle-example {
    align-self: center;
    background: #fbf7ea;
    border-radius: 12px;
    margin: 22px 22px 22px 0;
    min-width: 0;
    padding: 22px;
  }

  .damage-equation,
  .score-equation {
    align-items: center;
    display: grid;
    gap: 7px;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
    justify-content: space-between;
    text-align: center;
  }

  .damage-equation {
    margin-top: 25px;
  }

  .damage-equation > span,
  .score-equation > span {
    align-items: center;
    color: ${palette.muted};
    display: flex;
    flex: 1;
    flex-direction: column;
    font-size: 12px;
    line-height: 1.5;
    position: relative;
  }

  .damage-equation strong {
    color: ${palette.text};
    font-family: ${fonts.display};
    font-size: 33px;
    font-weight: 500;
  }

  .damage-equation > span > svg {
    color: #9b9e83;
    position: absolute;
    top: -18px;
  }

  .damage-equation > b,
  .score-equation > b {
    color: #a69a7a;
    font-size: 20px;
    font-weight: 400;
  }

  .damage-equation .effective-damage strong {
    color: ${palette.moss};
  }

  .score-equation {
    border-bottom: 1px solid ${palette.line};
    border-top: 1px solid ${palette.line};
    margin-top: 24px;
    padding: 21px 0;
  }

  .score-equation strong {
    color: ${palette.text};
    font-size: 23px;
    font-weight: 650;
  }

  .score-equation > span:last-child strong {
    color: ${palette.moss};
  }

  .battle-example > p {
    color: ${palette.muted};
    font-size: 14px;
    margin-top: 15px;
  }

  .battle-checklist {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 12px 21px;
    justify-content: center;
  }

  .battle-checklist span {
    align-items: center;
    color: #62725e;
    display: inline-flex;
    font-size: 12px;
    gap: 6px;
  }

  .battle-checklist svg {
    color: ${palette.moss};
  }

  .reference-shelf {
    border-top: 1px solid ${palette.line};
    padding-top: 28px;
  }

  .table-scroll {
    max-width: 100%;
    overflow-x: auto;
  }

  .table-scroll:focus-visible {
    outline: 3px solid ${palette.gold};
    outline-offset: 4px;
  }

  table {
    border-collapse: collapse;
    font-size: 14px;
    min-width: 540px;
    text-align: left;
    width: 100%;
  }

  th {
    color: #8a7955;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.07em;
    padding: 0 10px 12px;
    text-transform: uppercase;
  }

  td {
    border-top: 1px solid ${palette.lineSoft};
    padding: 10px;
  }

  td:first-child {
    color: ${palette.text};
    font-weight: 650;
    white-space: nowrap;
  }

  .table-item {
    align-items: center;
    display: inline-flex;
    gap: 8px;
  }

  .table-item > svg {
    flex-shrink: 0;
  }

  .defense-list {
    border-top: 1px solid ${palette.line};
    display: grid;
    gap: 15px;
    grid-template-columns: repeat(3, 1fr);
    margin-top: 18px;
    padding-top: 18px;
  }

  .defense-list > div {
    align-items: center;
    display: flex;
    flex-direction: column;
    gap: 3px;
    text-align: center;
  }

  .defense-list strong {
    color: ${palette.text};
    font-size: 12px;
  }

  .defense-list span {
    color: ${palette.muted};
    font-size: 12px;
  }

  .defense-rule {
    color: ${palette.muted};
    font-size: 12px;
    margin-top: 14px;
    text-align: center;
  }

  .guide-footer {
    align-items: center;
    color: #8a7955;
    display: flex;
    font-size: 14px;
    gap: 10px;
    justify-content: center;
    padding: 12px 0;
    text-align: center;
  }

  .guide-footer svg {
    flex-shrink: 0;
  }

  @media (max-width: 1050px) {
    .diagram-card {
      padding: 20px;
    }

    .harvest-flow {
      gap: 2px;
      grid-template-columns: 1fr 12px 1fr 12px 1fr;
    }

    .icon-disc {
      height: 58px;
      width: 58px;
    }

    .flow-arrow {
      margin-top: 21px;
      width: 13px;
    }

    .plot-composition {
      gap: 10px;
      grid-template-columns: 1.4fr 1fr;
    }

    .battle-path {
      align-items: flex-start;
      flex-direction: column;
      gap: 7px;
    }

    .battle-path > svg {
      display: none;
    }
  }

  @media (max-width: 780px) {
    gap: 30px;

    .guide-hero {
      grid-template-columns: 1fr;
    }

    .hero-copy {
      padding: 29px;
    }

    .hero-copy h2 {
      font-size: 43px;
    }

    .hero-copy h2 br {
      display: none;
    }

    .hero-copy .hero-description {
      max-width: 420px;
    }

    .hero-art {
      min-height: 235px;
    }

    .hero-art::after {
      background:
        linear-gradient(180deg, ${palette.pine}, transparent 28%), linear-gradient(0deg, #102d2370, transparent 60%);
    }

    .hero-art img {
      object-position: center 48%;
    }

    .chapter-nav {
      gap: 7px 18px;
    }

    .chapter-nav > span {
      flex-basis: 100%;
    }

    .first-steps {
      grid-template-columns: 1fr 1fr;
    }

    .first-steps li:nth-child(3) {
      border-left: 0;
    }

    .first-steps li:nth-child(n + 3) {
      border-top: 1px solid ${palette.line};
    }

    .two-column {
      grid-template-columns: 1fr;
    }

    .harvest-flow {
      gap: 9px;
      grid-template-columns: 1fr 20px 1fr 20px 1fr;
      margin: 10px 0 25px;
    }

    .icon-disc {
      height: 76px;
      width: 76px;
    }

    .flow-arrow {
      margin-top: 29px;
      width: 18px;
    }

    .diagram-card > h3 {
      font-size: 27px;
    }

    .plot-composition {
      gap: 22px;
      grid-template-columns: 1.5fr 1fr;
      margin: 0 0 16px;
    }

    .plot-diagram {
      max-width: 310px;
    }

    .citizen-board {
      grid-template-columns: 1fr;
    }

    .citizen-facts {
      border-left: 0;
      border-top: 1px solid ${palette.line};
      grid-template-columns: 1fr 1fr;
    }

    .citizen-facts article {
      padding: 22px;
    }

    .citizen-facts article + article {
      border-left: 1px solid ${palette.line};
      border-top: 0;
    }

    .fact-icon {
      display: none;
    }

    .election-timeline p {
      max-width: none;
    }

    .battle-board {
      grid-template-columns: 1fr;
    }

    .battle-intro h3 {
      font-size: 29px;
    }

    .battle-intro h3 em {
      font-size: 29px;
    }

    .battle-intro > p {
      max-width: 450px;
    }

    .battle-path {
      align-items: center;
      flex-direction: row;
      gap: 15px;
    }

    .battle-path > svg {
      display: block;
    }

    .battle-example {
      margin: 0 20px 20px;
      padding: 25px;
    }
  }

  @media (max-width: 420px) {
    .hero-copy {
      padding: 24px;
    }

    .hero-copy h2 {
      font-size: 37px;
    }

    .hero-copy > p {
      font-size: 14px;
    }

    .hero-art {
      min-height: 190px;
    }

    .first-steps li {
      padding: 20px 15px;
    }

    .first-steps h3 {
      font-size: 14px;
    }

    .first-steps p {
      font-size: 14px;
    }

    .chapter-heading {
      gap: 11px;
    }

    .chapter-heading h2 {
      font-size: 26px;
    }

    .chapter-number {
      flex-basis: 31px;
      font-size: 16px;
      height: 31px;
    }

    .diagram-card {
      padding: 18px;
    }

    .diagram-card > h3 {
      font-size: 25px;
    }

    .harvest-flow {
      gap: 15px;
      grid-template-columns: 1fr;
      text-align: left;
    }

    .harvest-flow > div {
      display: grid;
      gap: 3px 14px;
      grid-template-columns: 62px minmax(0, 1fr);
    }

    .icon-disc {
      height: 62px;
      width: 62px;
    }

    .flow-arrow {
      display: none;
    }

    .harvest-flow .icon-disc {
      grid-row: 1 / 3;
    }

    .harvest-flow strong {
      align-self: end;
      margin-top: 0;
    }

    .harvest-flow small {
      align-self: start;
      margin-top: 0;
      max-width: none;
    }

    .plot-composition {
      gap: 18px;
      grid-template-columns: 1fr;
    }

    .plot-diagram {
      margin: 0 auto;
      max-width: 260px;
    }

    .plot-legend {
      gap: 14px;
      grid-template-columns: 1fr 1fr;
    }

    .citizen-facts {
      grid-template-columns: 1fr;
    }

    .citizen-facts article + article {
      border-left: 0;
      border-top: 1px solid ${palette.line};
    }

    .citizen-facts h3 br {
      display: none;
    }

    .battle-path {
      gap: 9px;
    }

    .battle-path span {
      flex-basis: 100%;
      gap: 5px;
    }

    .battle-path > svg {
      display: none;
    }

    .battle-example {
      margin: 0 15px 15px;
      padding: 18px;
    }

    .battle-intro {
      padding: 25px;
    }

    .battle-checklist {
      align-items: flex-start;
      gap: 8px;
      justify-content: flex-start;
    }

    .battle-checklist span {
      flex-basis: calc(50% - 4px);
      font-size: 12px;
    }
  }
`;
