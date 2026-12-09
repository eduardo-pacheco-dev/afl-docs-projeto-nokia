import { useRef, useState } from 'react';
import {
  Button,
  Checkbox,
  IconButton,
  InlineNotification,
  TextInput,
  Tile,
} from '@carbon/react';
import {
  Add,
  Checkmark,
  Close,
  Draggable,
  Edit,
  TrashCan,
} from '@carbon/icons-react';

function gerarId(label, usados) {
  const base =
    String(label || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'TAREFA';
  let id = base;
  let contador = 1;

  while (usados.includes(id)) {
    contador += 1;
    id = `${base}_${contador}`;
  }

  return id;
}

/**
 * Configuração das tarefas do checklist.
 */
export default function ChecklistConfigCard({ items, saving, onChange }) {
  const [input, setInput] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const draggedRef = useRef(null);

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

    const id = gerarId(
      label,
      lista.map((item) => item.id)
    );

    onChange([...lista, { id, label, requerAnexo: false }]);
    setInput('');
    setFeedback(null);
  };

  const startEdit = (item) => {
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

  const removeItem = (item) => {
    onChange(lista.filter((atual) => atual.id !== item.id));
    if (editingId === item.id) {
      cancelEdit();
    }
    setFeedback(null);
  };

  const toggleRequerAnexo = (item, checked) => {
    onChange(
      lista.map((atual) =>
        atual.id === item.id
          ? { ...atual, requerAnexo: checked }
          : atual
      )
    );
    setFeedback(null);
  };

  const reorder = (fromIndex, toIndex) => {
    if (fromIndex === toIndex || fromIndex === null) {
      return;
    }

    const next = [...lista];
    const [moved] = next.splice(fromIndex, 1);

    next.splice(toIndex, 0, moved);
    onChange(next);
    setFeedback(null);
  };

  const handleDragStart = (index, event) => {
    draggedRef.current = index;
    setDraggedIndex(index);
    setDragOverIndex(null);

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
    }
  };

  const handleDragOver = (index, event) => {
    if (draggedRef.current === null) {
      return;
    }

    event.preventDefault();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }

    setDragOverIndex(index);
  };

  const handleDrop = (index, event) => {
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
      <h2 className="config-card__title">Checklist</h2>
      <p className="config-card__description">
        Tarefas da timeline exibida nos detalhes do serviço.
      </p>

      {feedback && (
        <div className="config-feedback">
          <InlineNotification
            kind={feedback.kind}
            lowContrast
            title={feedback.title}
            subtitle={feedback.subtitle}
            onCloseButtonClick={() => setFeedback(null)}
          />
        </div>
      )}

      <ul className="config-list checklist-config-list">
        {lista.map((item, index) => {
          const editando = editingId === item.id;
          const arrastando = draggedIndex === index;
          const sobre = dragOverIndex === index;

          return (
            <li
              key={item.id}
              className={[
                'config-list__item',
                'config-list__item--sortable',
                'checklist-config-item',
                arrastando ? 'config-list__item--dragging' : '',
                sobre ? 'config-list__item--drag-over' : '',
                editando ? 'config-list__item--editing' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              draggable={!saving && !editando}
              onDragStart={
                editando ? undefined : (event) => handleDragStart(index, event)
              }
              onDragOver={(event) => handleDragOver(index, event)}
              onDrop={(event) => handleDrop(index, event)}
              onDragEnd={handleDragEnd}
            >
              <span className="config-list__handle" aria-hidden="true">
                <Draggable size={16} />
              </span>

              <div className="checklist-config-item__body">
                {editando ? (
                  <TextInput
                    className="config-list__edit"
                    id={`config-edit-checklist-${item.id}`}
                    labelText="Editar tarefa"
                    hideLabel
                    size="sm"
                    autoFocus
                    value={editValue}
                    onFocus={(event) => event.target.select()}
                    onClick={(event) => event.target.select()}
                    onChange={(event) => {
                      setEditValue(event.target.value);
                      setEditError('');
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        commitEdit();
                      }
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        cancelEdit();
                      }
                    }}
                    invalid={Boolean(editError)}
                    invalidText={editError}
                    disabled={saving}
                  />
                ) : (
                  <span className="config-list__label">{item.label}</span>
                )}

                <Checkbox
                  id={`config-requer-anexo-${item.id}`}
                  labelText="Exige anexo"
                  checked={item.requerAnexo}
                  disabled={saving || editando}
                  onChange={(event, { checked }) =>
                    toggleRequerAnexo(item, checked)
                  }
                />
              </div>

              <div className="config-list__actions">
                {editando ? (
                  <>
                    <IconButton
                      label="Salvar alteração"
                      kind="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={commitEdit}
                    >
                      <Checkmark />
                    </IconButton>
                    <IconButton
                      label="Cancelar edição"
                      kind="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={cancelEdit}
                    >
                      <Close />
                    </IconButton>
                  </>
                ) : (
                  <>
                    <IconButton
                      label={`Editar ${item.label}`}
                      kind="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={() => startEdit(item)}
                    >
                      <Edit />
                    </IconButton>
                    <IconButton
                      label={`Remover ${item.label}`}
                      kind="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={() => removeItem(item)}
                    >
                      <TrashCan />
                    </IconButton>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="config-hint">
        Arraste as tarefas para definir a ordem. Marque “Exige anexo” para
        impedir a conclusão sem um documento anexado.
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
