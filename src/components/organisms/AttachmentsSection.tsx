import { useEffect, useState, type ChangeEvent } from 'react';
import { Tile } from '@carbon/react';
import { Attachment } from '@carbon/icons-react';
import { api } from '../../api';
import {
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_MAX_LABEL,
  ATTACHMENT_TYPES,
} from '../../constants';
import { useUploadProgress } from '../../hooks/useUploadProgress';
import type { Attachment as AttachmentModel, Feedback, Service } from '../../types';
import { getErrorMessage, readFileAsBase64 } from '../../utils';
import FeedbackNotice from '../atoms/FeedbackNotice';
import AttachmentGroup from '../molecules/AttachmentGroup';

export interface AttachmentsSectionProps {
  service: Service;
  onUpdated: (service: Service) => void;
}

/**
 * Seção de anexos do serviço, agrupados por tipo de documento.
 */
export default function AttachmentsSection({
  service,
  onUpdated,
}: AttachmentsSectionProps) {
  const [uploadTipo, setUploadTipo] = useState('');
  const [removing, setRemoving] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const { upload, start, setReadProgress, beginSend, complete, reset } =
    useUploadProgress();
  const anexos = Array.isArray(service.anexos) ? service.anexos : [];
  const busy = Boolean(upload) || Boolean(removing);

  useEffect(() => {
    if (!upload) {
      setUploadTipo('');
    }
  }, [upload]);

  const handleUpload = async (
    tipo: string,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const input = event.target;
    const file = input.files && input.files[0];

    if (!file) {
      return;
    }

    setFeedback(null);

    if (file.size > ATTACHMENT_MAX_BYTES) {
      setFeedback({
        kind: 'error',
        title: 'Arquivo muito grande',
        subtitle: `Cada anexo pode ter no máximo ${ATTACHMENT_MAX_LABEL}.`,
      });
      input.value = '';
      return;
    }

    try {
      setUploadTipo(tipo);
      start(file.name);
      const base64 = await readFileAsBase64(file, setReadProgress);

      beginSend();
      const updated = await api.anexar(service.id, tipo, {
        nome: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64,
      });

      complete();
      onUpdated(updated);
      setFeedback({
        kind: 'success',
        title: 'Anexo enviado',
        subtitle: `“${file.name}” foi anexado como ${tipo}.`,
      });
    } catch (error) {
      reset();
      setFeedback({
        kind: 'error',
        title: 'Não foi possível enviar o anexo',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em alguns instantes.'
        ),
      });
    } finally {
      input.value = '';
    }
  };

  const handleRemove = async (anexo: AttachmentModel) => {
    const confirmado = window.confirm(
      `Remover o anexo “${anexo.nome}”? O arquivo também será movido para a lixeira do Drive.`
    );

    if (!confirmado) {
      return;
    }

    setFeedback(null);

    try {
      setRemoving(anexo.id);
      const updated = await api.removerAnexo(service.id, anexo.id);

      onUpdated(updated);
      setFeedback({
        kind: 'success',
        title: 'Anexo removido',
        subtitle: `“${anexo.nome}” foi removido do serviço.`,
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível remover o anexo',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em alguns instantes.'
        ),
      });
    } finally {
      setRemoving('');
    }
  };

  return (
    <Tile className="details-card attachments-card">
      <div className="details-card__header">
        <Attachment size={20} className="details-card__icon" />
        <h2 className="details-card__title">Anexos</h2>
      </div>

      <p className="attachments-description">
        Documentos técnicos vinculados ao serviço. Cada arquivo pode ter até{' '}
        {ATTACHMENT_MAX_LABEL}.
      </p>

      {feedback && (
        <div className="attachments-feedback">
          <FeedbackNotice
            feedback={feedback}
            onClose={() => setFeedback(null)}
          />
        </div>
      )}

      <div className="attachments-grid">
        {ATTACHMENT_TYPES.map((tipo) => (
          <AttachmentGroup
            key={tipo.id}
            type={tipo}
            serviceId={service.id}
            attachments={anexos.filter((anexo) => anexo.tipo === tipo.id)}
            upload={upload && uploadTipo === tipo.id ? upload : null}
            busy={busy}
            onUpload={handleUpload}
            onRemove={handleRemove}
          />
        ))}
      </div>
    </Tile>
  );
}
