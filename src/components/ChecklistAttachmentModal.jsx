import { useEffect, useState } from 'react';
import {
  FileUploaderButton,
  InlineNotification,
  Modal,
  Select,
  SelectItem,
} from '@carbon/react';
import { Attachment } from '@carbon/icons-react';
import { api } from '../api.js';
import {
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_TYPES,
} from '../constants.js';
import { formatFileSize, readFileAsBase64 } from '../utils.js';

/**
 * Modal para anexar um documento e concluir uma tarefa do checklist.
 */
export default function ChecklistAttachmentModal({
  open,
  item,
  servicoId,
  onClose,
  onUploaded,
  onComplete,
}) {
  const [tipo, setTipo] = useState(ATTACHMENT_TYPES[0].id);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const tipoAtual =
    ATTACHMENT_TYPES.find((option) => option.id === tipo) ||
    ATTACHMENT_TYPES[0];

  useEffect(() => {
    if (open) {
      setTipo(ATTACHMENT_TYPES[0].id);
      setFile(null);
      setSaving(false);
      setError('');
    }
  }, [open]);

  const handleFile = (event) => {
    const selected = event.target.files && event.target.files[0];

    if (!selected) {
      return;
    }

    setError('');

    if (selected.size > ATTACHMENT_MAX_BYTES) {
      setFile(null);
      setError('Cada anexo pode ter no máximo 10 MB.');
      event.target.value = '';
      return;
    }

    setFile(selected);
    event.target.value = '';
  };

  const handleSubmit = async (event) => {
    if (event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
    if (!file || saving) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const base64 = await readFileAsBase64(file);
      const updated = await api.anexar(servicoId, tipo, {
        nome: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64,
      });

      onUploaded(updated);
      await onComplete();
      onClose();
    } catch (caught) {
      setError(
        caught && caught.message
          ? caught.message
          : 'Não foi possível anexar o documento.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      modalHeading="Anexar documento"
      modalLabel="Checklist"
      primaryButtonText={saving ? 'Enviando…' : 'Anexar e concluir'}
      secondaryButtonText="Cancelar"
      onRequestClose={() => {
        if (!saving) {
          onClose();
        }
      }}
      onRequestSubmit={handleSubmit}
      primaryButtonDisabled={!file || saving}
      hasScrollingContent
      size="sm"
      selectorPrimaryFocus="#checklist-anexo-tipo"
    >
      <div className="checklist-attachment-modal">
        <p className="checklist-attachment-modal__text">
          A tarefa <strong>{item ? item.label : ''}</strong> exige um documento
          anexado ao serviço. Selecione o tipo e o arquivo para concluí-la.
        </p>

        {error && (
          <InlineNotification
            kind="error"
            lowContrast
            title="Não foi possível anexar"
            subtitle={error}
            onCloseButtonClick={() => setError('')}
          />
        )}

        <Select
          id="checklist-anexo-tipo"
          labelText="Tipo de documento"
          value={tipo}
          onChange={(event) => {
            setTipo(event.target.value);
            setFile(null);
          }}
          disabled={saving}
        >
          {ATTACHMENT_TYPES.map((option) => (
            <SelectItem
              key={option.id}
              value={option.id}
              text={option.label}
            />
          ))}
        </Select>

        <div className="checklist-attachment-modal__file">
          <FileUploaderButton
            id={`checklist-anexo-file-${item ? item.id : 'item'}`}
            labelText="Selecionar arquivo"
            buttonKind="tertiary"
            size="sm"
            accept={tipoAtual.accept}
            disabled={saving}
            onChange={handleFile}
          />
          {file ? (
            <span className="checklist-attachment-modal__file-meta">
              <Attachment size={16} />
              {file.name} · {formatFileSize(file.size)}
            </span>
          ) : (
            <span className="checklist-attachment-modal__file-meta">
              Nenhum arquivo selecionado. Limite de 10 MB.
            </span>
          )}
        </div>
      </div>
    </Modal>
  );
}
