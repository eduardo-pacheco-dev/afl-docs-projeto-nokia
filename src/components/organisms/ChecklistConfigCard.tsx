import { useRef, useState, type DragEvent } from 'react';
import { Button, TextInput, Tile } from '@carbon/react';
import { Add } from '@carbon/icons-react';
import {
  clampSlaDias,
  generateChecklistId,
} from '../../domain/checklist';
import type { ChecklistItemConfig, Feedback } from '../../types';
import FeedbackNotice from '../atoms/FeedbackNotice';
import ChecklistConfigRow from '../molecules/ChecklistConfigRow';

export interface ChecklistConfigCardProps {
  items: ChecklistItemConfig[];
  saving: boolean;
  onChange: (items: ChecklistItemConfig[]) => void;
}

/**
 * Configuração das tarefas do checklist.
 */
export default function ChecklistConfigCard({
  items,
  saving,
  onChange,
}: ChecklistConfigCardProps) {
  const [input, setInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const draggedRef = useRef<number | null>(null);

  const lista = Array.isArray(items) ? items : [];

  const addItem = () => {
    const label = input.trim();

    if (!label) {
      setFeedback({
        kind: 'error',
        title: 'Informe uma tarefa',
        subtitle: 'Digite o nome da tarefa do checklist.',
      });
      return;
    }
    if (label.length > 80) {
      setFeedback({
        kind: 'error',
        title: 'Valor muito longo',
        subtitle: 'Use no máximo 80 caracteres.',
      });
      return;
    }
    if (
      lista.some(
        (item) =>
          item.label.toLocaleLowerCase('pt-BR') ===
          label.toLocaleLowerCase('pt-BR')
      )
    ) {
      setFeedback({
        kind: 'error',
        title: 'Tarefa duplicada',
        subtitle: `"${label}" já existe no checklist.`,
      });
      return;
    }

    const id = generateChecklistId(
      label,
      lista.map((item) => item.id)
    );

    onChange([...lista, { id, label, requerAnexo: false, slaDias: 1 }]);
    setInput('');
    setFeedback(null);
  };

  const startEdit = (item: ChecklistItemConfig) => {
    if (saving) {
      return;
    }

    setEditingId(item.id);
    setEditValue(item.label);
    setEditError('');
    setFeedback(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError('');
  };

  const commitEdit = () => {
    if (!editingId) {
      return;
    }

    const label = editValue.trim();

    if (!label) {
      setEditError('Informe uma tarefa.');
      return;
    }
    if (label.length > 80) {
      setEditError('Use no máximo 80 caracteres.');
      return;
    }
    if (
      lista.some(
        (item) =>
          item.id !== editingId &&
          item.label.toLocaleLowerCase('pt-BR') ===
            label.toLocaleLowerCase('pt-BR')
      )
    ) {
      setEditError(`"${label}" já existe no checklist.`);
      return;
    }

    onChange(
      lista.map((item) =>
        item.id === editingId ? { ...item, label } : item
      )
    );
    setEditingId(null);
    setEditError('');
    setFeedback(null);
  };

  const removeItem = (item: ChecklistItemConfig) => {
    onChange(lista.filter((atual) => atual.id !== item.id));
    if (editingId === item.id) {
      cancelEdit();
    }
    setFeedback(null);
  };

  const toggleRequerAnexo = (
    item: ChecklistItemConfig,
    checked: boolean
  ) => {
    onChange(
      lista.map((atual) =>
        atual.id === item.id
          ? { ...atual, requerAnexo: checked }
          : atual
      )
    );
    setFeedback(null);
  };

  const changeSla = (
    item: ChecklistItemConfig,
    value: number | string
  ) => {
    const numero = Math.round(Number(value));

    if (!Number.isFinite(numero)) {
      return;
    }

    const slaDias = clampSlaDias(numero);

    onChange(
      lista.map((atual) =>
        atual.id === item.id ? { ...atual, slaDias } : atual
      )
    );
    setFeedback(null);
  };

  const reorder = (fromIndex: number | null, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex === null) {
      return;
    }

    const next = [...lista];
    const [moved] = next.splice(fromIndex, 1);

    next.splice(toIndex, 0, moved);
    onChange(next);
    setFeedback(null);
  };

  const handleDragStart = (
    index: number,
    event: DragEvent<HTMLLIElement>
  ) => {
    draggedRef.current = index;
    setDraggedIndex(index);
    setDragOverIndex(null);

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
    }
  };

  const handleDragOver = (
    index: number,
    event: DragEvent<HTMLLIElement>
  ) => {
    if (draggedRef.current === null) {
      return;
    }

    event.preventDefault();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }

    setDragOverIndex(index);
  };

  const handleDrop = (index: number, event: DragEvent<HTMLLIElement>) => {
    event.preventDefault();
    reorder(draggedRef.current, index);
    draggedRef.current = null;
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    draggedRef.current = null;
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  return (
    <Tile className="config-card checklist-config-card">
      <h2 className="config-card__title">Tarefas</h2>
      <p className="config-card__description">
        Tarefas da timeline exibida nos detalhes do serviço.
      </p>

      {feedback && (
        <div className="config-feedback">
          <FeedbackNotice
            feedback={feedback}
            onClose={() => setFeedback(null)}
          />
        </div>
      )}

      <ul className="config-list checklist-config-list">
        {lista.map((item, index) => {
          const editando = editingId === item.id;

          return (
            <ChecklistConfigRow
              key={item.id}
              item={item}
              index={index}
              editing={editando}
              editValue={editValue}
              editError={editError}
              saving={saving}
              dragging={draggedIndex === index}
              dragOver={dragOverIndex === index}
              onStartEdit={startEdit}
              onCancelEdit={cancelEdit}
              onEditChange={(value) => {
                setEditValue(value);
                setEditError('');
              }}
              onCommitEdit={commitEdit}
              onRemove={removeItem}
              onToggleAnexo={toggleRequerAnexo}
              onSlaChange={changeSla}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
            />
          );
        })}
      </ul>

      <p className="config-hint">
        Arraste as tarefas para definir a ordem. O SLA é a duração da tarefa
        em dias úteis e define as barras do cronograma em cascata. Marque
        “Exige anexo” para impedir a conclusão sem um documento anexado.
      </p>

      <div className="config-add">
        <TextInput
          id="config-add-checklist"
          labelText="Nova tarefa"
          placeholder="Ex.: Validação final"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addItem();
            }
          }}
          maxLength={80}
          size="sm"
          disabled={saving}
        />
        <Button
          type="button"
          kind="tertiary"
          size="sm"
          renderIcon={Add}
          disabled={saving}
          onClick={addItem}
        >
          Adicionar
        </Button>
      </div>
    </Tile>
  );
}
