import {LoaderCircle, X} from 'lucide-react';

import * as S from './Styles';
import {MessageImages} from './useMessageImages';

export interface AttachmentsProps {
  attachments: MessageImages;
  // True while the message is on its way: its pictures are then settled
  busy: boolean;
  maxImages: number;
}

// The pictures picked for the message being written, each with a way to take it out again
const Attachments = ({attachments, busy, maxImages}: AttachmentsProps) => {
  const {failedKey, images, progress, remove} = attachments;
  if (!images.length) return null;

  return (
    <S.Attachments aria-label="Pictures of your message" role="group">
      {images.map((image, index) => (
        <S.Attachment $failed={failedKey === image.key} key={image.key}>
          <img alt={image.file.name} src={image.url} />
          {progress?.key === image.key && (
            <S.AttachmentBusy>
              <LoaderCircle size={18} />
            </S.AttachmentBusy>
          )}
          <S.AttachmentRemove
            aria-label={`Remove picture ${index + 1}`}
            disabled={busy || !!progress}
            onClick={() => remove(image.key)}
            title="Remove"
            type="button"
          >
            <X size={12} strokeWidth={3} />
          </S.AttachmentRemove>
        </S.Attachment>
      ))}
      <S.AttachmentsNote role="status">
        {progress
          ? `Sending picture ${progress.current} of ${progress.total}…`
          : `${images.length} of ${maxImages} pictures`}
      </S.AttachmentsNote>
    </S.Attachments>
  );
};

export default Attachments;
