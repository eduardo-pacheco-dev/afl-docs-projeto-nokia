import { useState } from 'react';
import {
  FileUploaderButton,
  IconButton,
  InlineNotification,
  Loading,
  Tile,
} from '@carbon/react';
import { Attachment, TrashCan } from '@carbon/icons-react';
import { api } from '../api.js';
import {
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_TYPES,
} from '../constants.js';
import {
  formatDateTime,
  formatFileSize,
  readFileAsBase64,
} from '../utils.js';

/**
 * Seção de anexos (TSSR, DOC-D e DWG) de um serviço.
 */
export default function AttachmentsSection({ service, onUpdated }) {
  const [uploading, setUploading] = useState('');
  const [removing, setRemoving] = useState('');
  const [feedback, setFeedback] = useState(null);
  const anexos = Array.isArray(service.anexos) ? service.anexos : [];
  const busy = Boolean(uploading) || Boolean(removing);

  const handleUpload = async (tipo, event) => {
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
        subtitle: 'Cada anexo pode ter no máximo 10 MB.',
      });
      input.value = '';
      return;
    }

    try {
      setUploading(tipo);
      const base64 = await readFileAsBase64(file);
      const updated = await api.anexar(service.id, tipo, {
        nome: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64,
      });

      onUpdated(updated);
      setFeedback({
        kind: 'success',
        title: 'Anexo enviado',
        subtitle: `“${file.name}” foi anexado como ${tipo}.`,
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível enviar o anexo',
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
      });
    } finally {
      setUploading('');
      input.value = '';
    }
  };

  const handleRemove = async (anexo) => {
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
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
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
        Documentos técnicos vinculados ao serviço. Cada arquivo pode ter até
        10 MB.
      </p>

      {feedback && (
        <div className="attachments-feedback">
          <InlineNotification
            kind={feedback.kind}
            lowContrast
            title={feedback.title}
            subtitle={feedback.subtitle}
            onCloseButtonClick={() => setFeedback(null)}
          />
        </div>
      )}

      <div className="attachments-grid">
        {ATTACHMENT_TYPES.map((tipo) => {
          const arquivos = anexos.filter(
            (anexo) => anexo.tipo === tipo.id
          );
          const enviando = uploading === tipo.id;

          return (
            <section className="attachment-group" key={tipo.id}>
              <div className="attachment-group__header">
                <div className="attachment-group__heading">
                  <h3 className="attachment-group__title">{tipo.label}</h3>
                  <p className="attachment-group__hint">
                    {tipo.description}
                  </p>
                </div>
                <FileUploaderButton
                  id={`anexo-${tipo.id}-${service.id}`}
                  labelText={enviando ? 'Enviando…' : 'Anexar'}
                  buttonKind="tertiary"
                  size="sm"
                  accept={tipo.accept}
                  disabled={busy}
                  onChange={(event) => handleUpload(tipo.id, event)}
                />
              </div>

              {enviando && (
                <Loading
                  small
                  description="Enviando anexo"
                  withOverlay={false}
                />
              )}

              {arquivos.length === 0 ? (
                <p className="attachment-group__empty">
                  Nenhum arquivo anexado.
                </p>
              ) : (
                <ul className="attachment-list">
                  {arquivos.map((anexo) => (
                    <li className="attachment-item" key={anexo.id}>
                      <Attachment
                        size={16}
                        className="attachment-item__icon"
                      />
                      <div className="attachment-item__info">
                        <a
                          className="attachment-item__name"
                          href={anexo.url}
                          target="_blank"
                          rel="noreferrer"
                          title={anexo.nome}
                        >
                          {anexo.nome}
                        </a>
                        <span className="attachment-item__meta">
                          {formatFileSize(anexo.tamanho)} ·{' '}
                          {formatDateTime(anexo.criadoEm)}
                        </span>
                      </div>
                      <IconButton
                        label={`Remover ${anexo.nome}`}
                        kind="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => handleRemove(anexo)}
                      >
                        <TrashCan />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </Tile>
  );
}
