import {FormEvent, ReactNode, useId, useState} from 'react';

import Button, {ButtonColor, ButtonType} from 'components/Button';
import {ModalBody, ModalFooter} from 'components/Modal';
import {SFC} from 'types';
import {MARKETPLACE_LIMITS} from 'utils/marketplace';

import * as S from './Styles';

export interface ActionModalProps {
  close(): void;
  confirmColor?: ButtonColor;
  confirmDisabled?: boolean;
  confirmText: string;
  header: string;
  message: ReactNode;
  // Resolves once the request settles. The modal stays open and locked while it runs.
  onConfirm(reason: string): Promise<void>;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  reasonRequired?: boolean;
}

/**
 * Confirms an action on a bounty before it is sent, most of all the ones that move TNB. Optionally asks for a reason,
 * which the creator, the developer and staff see later.
 */
const ActionModal: SFC<ActionModalProps> = ({
  className,
  close,
  confirmColor = ButtonColor.primary,
  confirmDisabled = false,
  confirmText,
  header,
  message,
  onConfirm,
  reasonLabel,
  reasonPlaceholder,
  reasonRequired = false,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reason, setReason] = useState('');
  const reasonId = useId();
  const trimmedReason = reason.trim();
  const isReasonMissing = reasonRequired && !trimmedReason;

  const handleClose = () => {
    if (!isSubmitting) close();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // The modal renders in a portal, but React still bubbles its submit to any form the modal was opened from
    event.stopPropagation();
    if (confirmDisabled || isSubmitting || isReasonMissing) return;
    setIsSubmitting(true);
    try {
      await onConfirm(trimmedReason);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <S.Modal className={className} close={handleClose} disableOverlayClick={isSubmitting} header={header}>
      <form onSubmit={handleSubmit}>
        <ModalBody>
          <S.Message>{message}</S.Message>
          {reasonLabel && (
            <S.ReasonField>
              <S.Label htmlFor={reasonId}>
                {reasonLabel}
                {reasonRequired && <S.Required aria-hidden="true">*</S.Required>}
              </S.Label>
              <S.Textarea
                aria-required={reasonRequired}
                id={reasonId}
                maxLength={MARKETPLACE_LIMITS.reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={reasonPlaceholder}
                rows={5}
                value={reason}
              />
            </S.ReasonField>
          )}
        </ModalBody>
        <ModalFooter>
          <Button color={ButtonColor.secondary} disabled={isSubmitting} onClick={handleClose} text="Go back" />
          <Button
            color={confirmColor}
            isSubmitting={isSubmitting}
            isValid={!confirmDisabled && !isReasonMissing}
            text={confirmText}
            type={ButtonType.submit}
          />
        </ModalFooter>
      </form>
    </S.Modal>
  );
};

export default ActionModal;
