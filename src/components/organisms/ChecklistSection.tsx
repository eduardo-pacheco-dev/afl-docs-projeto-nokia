import { useState } from 'react';
import { ProgressIndicator, ProgressStep } from '@carbon/react';
import { Task } from '@carbon/icons-react';
import { api } from '../../api';
import { normalizeChecklistItems } from '../../domain/checklist';
import type { ChecklistItem, Feedback, Service } from '../../types';
import { formatDateTime, getErrorMessage } from '../../utils';
import DetailsCard from '../atoms/DetailsCard';
import FeedbackNotice from '../atoms/FeedbackNotice';
import ChecklistAttachmentModal from './ChecklistAttachmentModal';

export interface ChecklistSectionProps {
  service: Service;
  onUpdated: (service: Service) => void;
}

/**
 * Timeline operacional de um serviço: MOS, Instalação e RFA.
 */
export default function ChecklistSection({
  service,
  onUpdated,
}: ChecklistSectionProps) {
  const [busy, setBusy] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pendingAttachment, setPendingAttachment] =
    useState<ChecklistItem | null>(null);
  const checklist = normalizeChecklistItems(service.checklist);
  const concluidos = checklist.filter((item) => item.concluido).length;
  const temExigenciaAnexo = checklist.some(
    (item) => item.requerAnexo && !item.concluido
  );

  const handleToggle = async (item: ChecklistItem, checked: boolean) => {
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
        getErrorMessage(error, '').includes('Anexe um documento')
      ) {
        setFeedback(null);
        setPendingAttachment(item);
        return;
      }

      setFeedback({
        kind: 'error',
        title: 'Não foi possível atualizar a timeline',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em alguns instantes.'
        ),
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

  const handleStepClick = (index: number) => {
    const item = checklist[index];

    if (item) {
      handleToggle(item, !item.concluido);
    }
  };

  return (
    <>
      <DetailsCard title="Checklist" icon={Task} className="checklist-card">
        <p className="checklist-summary">
          {concluidos} de {checklist.length} tarefas concluídas
        </p>

        {feedback && (
          <div className="checklist-feedback">
            <FeedbackNotice
              feedback={feedback}
              onClose={() => setFeedback(null)}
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
                ? `SLA ${item.slaDias}d · pendente · exige anexo`
                : `SLA ${item.slaDias}d · pendente`;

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
      </DetailsCard>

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
