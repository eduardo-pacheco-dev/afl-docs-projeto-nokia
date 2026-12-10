import type { ChangeEvent } from 'react';
import { FileUploaderButton } from '@carbon/react';
import type { AttachmentType } from '../../constants';
import type { UploadProgressState } from '../../hooks/useUploadProgress';
import type { Attachment } from '../../types';
import AttachmentItem from './AttachmentItem';
import AttachmentUploadProgress from './AttachmentUploadProgress';

export interface AttachmentGroupProps {
  type: AttachmentType;
  serviceId: string;
  attachments: Attachment[];
  upload: UploadProgressState | null;
  busy: boolean;
  onUpload: (typeId: string, event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (attachment: Attachment) => void;
}

/**
 * Grupo de anexos de um mesmo tipo (TSSR, DOC-D ou DWG).
 */
export default function AttachmentGroup({
  type,
  serviceId,
  attachments,
  upload,
  busy,
  onUpload,
  onRemove,
}: AttachmentGroupProps) {
  return (
    <section className="attachment-group">
      <div className="attachment-group__header">
        <div className="attachment-group__heading">
          <h3 className="attachment-group__title">{type.label}</h3>
          <p className="attachment-group__hint">{type.description}</p>
          <p className="attachment-group__formats">
            {type.accept.join(' · ')}
          </p>
        </div>
        <FileUploaderButton
          id={`anexo-${type.id}-${serviceId}`}
          labelText={upload ? 'Enviando…' : 'Anexar'}
          buttonKind="tertiary"
          size="sm"
          accept={type.accept}
          disabled={busy}
          onChange={(event) => onUpload(type.id, event)}
        />
      </div>

      {upload && <AttachmentUploadProgress upload={upload} />}

      {attachments.length === 0 ? (
        <p className="attachment-group__empty">Nenhum arquivo anexado.</p>
      ) : (
        <ul className="attachment-list">
          {attachments.map((attachment) => (
            <AttachmentItem
              key={attachment.id}
              attachment={attachment}
              busy={busy}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
