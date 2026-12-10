import { useEffect, useState, type ChangeEvent } from 'react';
import {
  FileUploaderButton,
  Modal,
  Select,
  SelectItem,
  TextInput,
} from '@carbon/react';
import { Attachment } from '@carbon/icons-react';
import { api } from '../../api';
import {
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_MAX_LABEL,
  ATTACHMENT_TYPES,
} from '../../constants';
import { useUploadProgress } from '../../hooks/useUploadProgress';
import type { ChecklistItem, Service } from '../../types';
import {
  formatFileSize,
  getErrorMessage,
  readFileAsBase64,
  todayIso,
} from '../../utils';
import FeedbackNotice from '../atoms/FeedbackNotice';
import AttachmentUploadProgress from '../molecules/AttachmentUploadProgress';
import type { Feedback } from '../../types';

export interface ChecklistAttachmentModalProps {
  open: boolean;
  item: ChecklistItem | null;
  servicoId: string;
  onClose: () => void;
  onUploaded: (service: Service) => void;
  onComplete: (data: string) => Promise<void>;
}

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
}: ChecklistAttachmentModalProps) {
  const [tipo, setTipo] = useState(ATTACHMENT_TYPES[0].id);
  const [data, setData] = useState(todayIso());
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const { upload, start, setReadProgress, beginSend, complete, reset } =
    useUploadProgress();
  const tipoAtual =
    ATTACHMENT_TYPES.find((option) => option.id === tipo) ||
    ATTACHMENT_TYPES[0];

  useEffect(() => {
    if (open) {
      setTipo(ATTACHMENT_TYPES[0].id);
      setData(todayIso());
      setFile(null);
      setSaving(false);
      setFeedback(null);
      reset();
    }
  }, [open, reset]);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const selected = input.files && input.files[0];

    if (!selected) {
      return;
    }

    setFeedback(null);

    if (selected.size > ATTACHMENT_MAX_BYTES) {
      setFile(null);
      setFeedback({
        kind: 'error',
        title: 'Arquivo muito grande',
        subtitle: `Cada anexo pode ter no máximo ${ATTACHMENT_MAX_LABEL}.`,
      });
      input.value = '';
      return;
    }

    setFile(selected);
    input.value = '';
  };

  const handleSubmit = async (event?: { preventDefault?: () => void }) => {
    event?.preventDefault?.();

    if (!file || !data || saving) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      start(file.name);
      const base64 = await readFileAsBase64(file, setReadProgress);

      beginSend();
      const updated = await api.anexar(servicoId, tipo, {
        nome: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64,
      });

      complete();
      onUploaded(updated);
      await onComplete(data);
      onClose();
    } catch (caught) {
      reset();
      setFeedback({
        kind: 'error',
        title: 'Não foi possível anexar',
        subtitle: getErrorMessage(
          caught,
          'Não foi possível anexar o documento.'
        ),
      });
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
      primaryButtonDisabled={!file || !data || saving}
      hasScrollingContent
      size="sm"
      selectorPrimaryFocus="#checklist-anexo-tipo"
    >
      <div className="checklist-attachment-modal">
        <p className="checklist-attachment-modal__text">
          A tarefa <strong>{item ? item.label : ''}</strong> exige um documento
          anexado ao serviço. Selecione o tipo e o arquivo para concluí-la.
        </p>

        {feedback && (
          <FeedbackNotice
            feedback={feedback}
            onClose={() => setFeedback(null)}
          />
        )}

        <TextInput
          id="checklist-anexo-data-conclusao"
          type="date"
          labelText="Data de conclusão"
          value={data}
          onChange={(event) => setData(event.target.value)}
          disabled={saving}
          required
        />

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
              Nenhum arquivo selecionado. Limite de {ATTACHMENT_MAX_LABEL}.
            </span>
          )}
        </div>

        {upload && <AttachmentUploadProgress upload={upload} />}
      </div>
    </Modal>
  );
}
