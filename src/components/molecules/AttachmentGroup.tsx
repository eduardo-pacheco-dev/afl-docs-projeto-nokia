import { FileUploaderDropContainer } from '@carbon/react';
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
  onUpload: (typeId: string, file: File) => void;
  onRemove: (attachment: Attachment) => void;
}

/**
 * Grupo de anexos de um mesmo tipo de documento, com área de arrastar e soltar.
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
      </div>

      <FileUploaderDropContainer
        id={`anexo-${type.id}-${serviceId}`}
        className="attachment-group__drop"
        labelText={
          upload
            ? 'Enviando…'
            : 'Arraste um arquivo aqui ou clique para anexar'
        }
        accept={type.accept}
        multiple={false}
        disabled={busy}
        onAddFiles={(_event, { addedFiles }) => {
          const file = addedFiles && addedFiles[0];

          if (file) {
            onUpload(type.id, file);
          }
        }}
      />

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
