import { useState } from 'react';
import {
  InlineNotification,
  ProgressIndicator,
  ProgressStep,
  Tile,
} from '@carbon/react';
import { Task } from '@carbon/icons-react';
import { api } from '../api.js';
import { formatDateTime } from '../utils.js';
import ChecklistAttachmentModal from './ChecklistAttachmentModal.jsx';

function normalizeChecklist(value) {
  const existentes = Array.isArray(value) ? value : [];

  return existentes.map((item) => ({
    id: item.id,
    label: item.label,
    requerAnexo: Boolean(item.requerAnexo),
    concluido: Boolean(item.concluido),
    concluidoEm: item.concluido ? String(item.concluidoEm || '') : '',
  }));
}

/**
 * Timeline operacional de um serviço: MOS, Instalação e RFA.
 */
export default function ChecklistSection({ service, onUpdated }) {
  const [busy, setBusy] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [pendingAttachment, setPendingAttachment] = useState(null);
  const checklist = normalizeChecklist(service.checklist);
  const concluidos = checklist.filter((item) => item.concluido).length;
  const temExigenciaAnexo = checklist.some(
    (item) => item.requerAnexo && !item.concluido
  );

  const handleToggle = async (item, checked) => {
    if (busy) {
      return;
    }

    if (
      checked &&
      item.requerAnexo &&
      (!Array.isArray(service.anexos) || service.anexos.length === 0)
    ) {
      setFeedback(null);
      setPendingAttachment(item);
      return;
    }

    setFeedback(null);

    try {
      setBusy(item.id);
      const updated = await api.atualizarChecklist(
        service.id,
        item.id,
        checked
      );

      onUpdated(updated);
    } catch (error) {
      if (
        checked &&
        error &&
        error.message &&
        error.message.includes('Anexe um documento')
      ) {
        setFeedback(null);
        setPendingAttachment(item);
        return;
      }

      setFeedback({
        kind: 'error',
        title: 'Não foi possível atualizar a timeline',
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
      });
    } finally {
      setBusy('');
    }
  };

  const handleAttachComplete = async () => {
    if (!pendingAttachment) {
      return;
    }

    const updated = await api.atualizarChecklist(
      service.id,
      pendingAttachment.id,
      true
    );

    onUpdated(updated);
  };

  const handleStepClick = (index) => {
    const item = checklist[index];

    if (item) {
      handleToggle(item, !item.concluido);
    }
  };

  return (
    <>
      <Tile className="details-card checklist-card">
        <div className="details-card__header">
          <Task size={20} className="details-card__icon" />
          <h2 className="details-card__title">Checklist</h2>
        </div>

        <p className="checklist-summary">
          {concluidos} de {checklist.length} tarefas concluídas
        </p>

        {feedback && (
          <div className="checklist-feedback">
            <InlineNotification
              kind={feedback.kind}
              lowContrast
              title={feedback.title}
              subtitle={feedback.subtitle}
              onCloseButtonClick={() => setFeedback(null)}
            />
          </div>
        )}

        <ProgressIndicator
          className="checklist-timeline"
          vertical
          currentIndex={-1}
          onChange={handleStepClick}
        >
          {checklist.map((item) => {
            const detalhe = item.concluido
              ? item.concluidoEm
                ? `Concluído em ${formatDateTime(item.concluidoEm)}`
                : 'Concluído'
              : item.requerAnexo
                ? 'Pendente · exige anexo'
                : 'Pendente';

            return (
              <ProgressStep
                key={item.id}
                label={item.label}
                description={detalhe}
                secondaryLabel={detalhe}
                complete={item.concluido}
                disabled={Boolean(busy)}
              />
            );
          })}
        </ProgressIndicator>

        <p className="checklist-hint">
          Clique em uma etapa para marcar ou desmarcar.
          {temExigenciaAnexo &&
            ' Etapas com “exige anexo” abrem o anexo de documento antes de concluir.'}
        </p>
      </Tile>

      <ChecklistAttachmentModal
        open={Boolean(pendingAttachment)}
        item={pendingAttachment}
        servicoId={service.id}
        onClose={() => setPendingAttachment(null)}
        onUploaded={onUpdated}
        onComplete={handleAttachComplete}
      />
    </>
  );
}
