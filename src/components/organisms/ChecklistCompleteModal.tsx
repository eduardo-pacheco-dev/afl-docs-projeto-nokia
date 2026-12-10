import { useEffect, useState } from 'react';
import { InlineNotification, Modal, TextInput } from '@carbon/react';
import type { ChecklistItem } from '../../types';
import { todayIso } from '../../utils';

export interface ChecklistCompleteModalProps {
  open: boolean;
  item: ChecklistItem | null;
  saving: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (data: string) => void;
}

/**
 * Modal para informar a data de conclusão de uma tarefa do checklist. A data
 * inicia com o dia atual e pode ser alterada antes de concluir.
 */
export default function ChecklistCompleteModal({
  open,
  item,
  saving,
  error = '',
  onClose,
  onConfirm,
}: ChecklistCompleteModalProps) {
  const [data, setData] = useState(todayIso());

  useEffect(() => {
    if (open) {
      setData(todayIso());
    }
  }, [open]);

  return (
    <Modal
      open={open}
      modalHeading="Concluir tarefa"
      modalLabel="Checklist"
      primaryButtonText={saving ? 'Salvando…' : 'Concluir'}
      secondaryButtonText="Cancelar"
      onRequestSubmit={() => {
        if (data) {
          onConfirm(data);
        }
      }}
      onRequestClose={() => {
        if (!saving) {
          onClose();
        }
      }}
      primaryButtonDisabled={!data || saving}
      size="sm"
      selectorPrimaryFocus="#checklist-data-conclusao"
    >
      <div className="checklist-complete-modal">
        <p className="checklist-complete-modal__text">
          Informe a data de conclusão da tarefa{' '}
          <strong>{item ? item.label : ''}</strong>. A data já vem preenchida
          com hoje e pode ser alterada.
        </p>

        {error && (
          <InlineNotification
            className="checklist-complete-modal__notification"
            kind="error"
            lowContrast
            hideCloseButton
            title="Não foi possível concluir"
            subtitle={error}
          />
        )}

        <TextInput
          id="checklist-data-conclusao"
          type="date"
          labelText="Data de conclusão"
          value={data}
          onChange={(event) => setData(event.target.value)}
          disabled={saving}
          required
        />
      </div>
    </Modal>
  );
}
