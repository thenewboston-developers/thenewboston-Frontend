import styled, {keyframes} from 'styled-components';

import {colors, fonts, modalBodyPadding, shadows} from 'styles';

const addOverlay = keyframes`
  from {
    background: rgba(0, 0, 0, 0);
  }
  to {
    background: rgba(44, 57, 103, 0.3);
  }
`;

const openModal = keyframes`
  from {
    opacity: 0;
    transform: translate(-50%, calc(-50% + 8px)) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
`;

export const CloseButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: 50%;
  color: ${colors.primary};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  height: 32px;
  justify-content: center;
  margin: -3px -4px -3px 12px;
  padding: 0;
  transition: background 0.15s ease;
  width: 32px;

  &:focus-visible {
    box-shadow: ${shadows.focusRing};
    outline: none;
  }

  @media (hover: hover) {
    &:hover {
      background: ${colors.whiteHover};
    }
  }
`;

export const Content = styled.div``;

export const Header = styled.div`
  align-items: center;
  border-bottom: 1px solid #f1f1f1;
  display: flex;
  font-weight: ${fonts.weight.bold};
  justify-content: space-between;
  padding: 12px 16px 10px;
  position: relative;
`;

export const Heading = styled.div`
  font-size: 20px;
  font-weight: 600;
  min-width: 0;
`;

// A modal that sets its own transform (a sheet on phones, for example) also sets its own animation
export const Modal = styled.div`
  animation: ${openModal} 0.18s ease-out;
  background: #fff;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  left: 50%;
  max-width: calc(100vw - 24px);
  outline: none;
  position: fixed;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 1000;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const ModalBody = styled.div`
  ${modalBodyPadding};
`;

export const ModalFooter = styled.div`
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 8px 16px 12px;
`;

export const Overlay = styled.div`
  animation: ${addOverlay} 0.3s forwards;
  height: 100vh;
  left: 0;
  position: fixed;
  top: 0;
  width: 100vw;
  z-index: 999;
`;
