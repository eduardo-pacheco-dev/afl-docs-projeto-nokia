import { useState } from 'react';
import {
  Checkbox,
  InlineNotification,
  ProgressBar,
  Tile,
} from '@carbon/react';
import { Task } from '@carbon/icons-react';
import { api } from '../api.js';
import { CHECKLIST_ITEMS } from '../constants.js';
import { formatDateTime } from '../utils.js';

function normalizeChecklist(value) {
  const existentes = Array.isArray(value) ? value : [];

  return CHECKLIST_ITEMS.map((item) => {
    const encontrado = existentes.find(
      (atual) => atual && atual.id === item.id
    );

    return {
      id: item.id,
      label: item.label,
      concluido: Boolean(encontrado && encontrado.concluido),
      concluidoEm:
        encontrado && encontrado.concluido
          ? String(encontrado.concluidoEm || '')
          : '',
    };
  });
}

/**
 * Checklist operacional de um serviço: MOS, Instalação e RFA.
 */
export default function ChecklistSection({ service, onUpdated }) {
  const [busy, setBusy] = useState('');
  const [feedback, setFeedback] = useState(null);
  const checklist = normalizeChecklist(service.checklist);
  const concluidos = checklist.filter((item) => item.concluido).length;
  const percentual = Math.round((concluidos / checklist.length) * 100);

  const handleToggle = async (item, checked) => {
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
      setFeedback({
        kind: 'error',
        title: 'Não foi possível atualizar o checklist',
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
      });
    } finally {
      setBusy('');
    }
  };

  return (
    <Tile className="details-card checklist-card">
      <div className="details-card__header">
        <Task size={20} className="details-card__icon" />
        <h2 className="details-card__title">Checklist</h2>
      </div>

      <ProgressBar
        className="checklist-progress"
        label={`${concluidos} de ${checklist.length} tarefas concluídas`}
        value={percentual}
        max={100}
        size="small"
        status={concluidos === checklist.length ? 'finished' : 'active'}
      />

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

      <ul className="checklist-list">
        {checklist.map((item) => (
          <li
            className={`checklist-item${
              item.concluido ? ' checklist-item--done' : ''
            }`}
            key={item.id}
          >
            <Checkbox
              id={`checklist-${service.id}-${item.id}`}
              labelText={item.label}
              checked={item.concluido}
              disabled={Boolean(busy)}
              onChange={(event, { checked }) => handleToggle(item, checked)}
            />
            {item.concluido && item.concluidoEm && (
              <span className="checklist-item__meta">
                Concluído em {formatDateTime(item.concluidoEm)}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Tile>
  );
}
