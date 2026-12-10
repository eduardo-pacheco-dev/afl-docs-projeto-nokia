import { IconButton } from '@carbon/react';
import { Attachment, TrashCan } from '@carbon/icons-react';
import type { Attachment as AttachmentModel } from '../../types';
import { formatDateTime, formatFileSize } from '../../utils';

export interface AttachmentItemProps {
  attachment: AttachmentModel;
  busy: boolean;
  onRemove: (attachment: AttachmentModel) => void;
}

/**
 * Arquivo anexado a um serviço.
 */
export default function AttachmentItem({
  attachment,
  busy,
  onRemove,
}: AttachmentItemProps) {
  return (
    <li className="attachment-item">
      <Attachment size={16} className="attachment-item__icon" />
      <div className="attachment-item__info">
        <a
          className="attachment-item__name"
          href={attachment.url}
          target="_blank"
          rel="noreferrer"
          title={attachment.nome}
        >
          {attachment.nome}
        </a>
        <span className="attachment-item__meta">
          {formatFileSize(attachment.tamanho)} ·{' '}
          {formatDateTime(attachment.criadoEm)}
        </span>
      </div>
      <IconButton
        label={`Remover ${attachment.nome}`}
        kind="ghost"
        size="sm"
        disabled={busy}
        onClick={() => onRemove(attachment)}
      >
        <TrashCan />
      </IconButton>
    </li>
  );
}
