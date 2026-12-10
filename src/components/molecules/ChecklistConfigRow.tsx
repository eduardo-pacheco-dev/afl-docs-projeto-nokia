import type { DragEvent } from 'react';
import {
  Checkbox,
  IconButton,
  NumberInput,
  TextInput,
} from '@carbon/react';
import {
  Checkmark,
  Close,
  Draggable,
  Edit,
  TrashCan,
} from '@carbon/icons-react';
import { CHECKLIST_SLA_MAX, CHECKLIST_SLA_MIN } from '../../constants';
import type { ChecklistItemConfig } from '../../types';

export interface ChecklistConfigRowProps {
  item: ChecklistItemConfig;
  editing: boolean;
  editValue: string;
  editError: string;
  saving: boolean;
  dragging: boolean;
  dragOver: boolean;
  onStartEdit: (item: ChecklistItemConfig) => void;
  onCancelEdit: () => void;
  onEditChange: (value: string) => void;
  onCommitEdit: () => void;
  onRemove: (item: ChecklistItemConfig) => void;
  onToggleAnexo: (item: ChecklistItemConfig, checked: boolean) => void;
  onSlaChange: (item: ChecklistItemConfig, value: number | string) => void;
  onDragStart: (index: number, event: DragEvent<HTMLLIElement>) => void;
  onDragOver: (index: number, event: DragEvent<HTMLLIElement>) => void;
  onDrop: (index: number, event: DragEvent<HTMLLIElement>) => void;
  onDragEnd: () => void;
  index: number;
}

/**
 * Linha de configuração de uma tarefa do checklist (nome, SLA e anexo).
 */
export default function ChecklistConfigRow({
  item,
  editing,
  editValue,
  editError,
  saving,
  dragging,
  dragOver,
  onStartEdit,
  onCancelEdit,
  onEditChange,
  onCommitEdit,
  onRemove,
  onToggleAnexo,
  onSlaChange,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  index,
}: ChecklistConfigRowProps) {
  const classes = [
    'config-list__item',
    'config-list__item--sortable',
    'checklist-config-item',
    dragging ? 'config-list__item--dragging' : '',
    dragOver ? 'config-list__item--drag-over' : '',
    editing ? 'config-list__item--editing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li
      className={classes}
      draggable={!saving && !editing}
      onDragStart={
        editing ? undefined : (event) => onDragStart(index, event)
      }
      onDragOver={(event) => onDragOver(index, event)}
      onDrop={(event) => onDrop(index, event)}
      onDragEnd={onDragEnd}
    >
      <span className="config-list__handle" aria-hidden="true">
        <Draggable size={16} />
      </span>

      <div className="checklist-config-item__body">
        {editing ? (
          <TextInput
            className="config-list__edit"
            id={`config-edit-checklist-${item.id}`}
            labelText="Editar tarefa"
            hideLabel
            size="sm"
            autoFocus
            value={editValue}
            onFocus={(event) =>
              (event.target as HTMLInputElement).select()
            }
            onClick={(event) =>
              (event.target as HTMLInputElement).select()
            }
            onChange={(event) => onEditChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                onCommitEdit();
              }
              if (event.key === 'Escape') {
                event.preventDefault();
                onCancelEdit();
              }
            }}
            invalid={Boolean(editError)}
            invalidText={editError}
            disabled={saving}
          />
        ) : (
          <span className="config-list__label">{item.label}</span>
        )}

        <div className="checklist-config-item__controls">
          <NumberInput
            className="checklist-config-item__sla"
            id={`config-sla-${item.id}`}
            label="SLA (dias úteis)"
            size="sm"
            min={CHECKLIST_SLA_MIN}
            max={CHECKLIST_SLA_MAX}
            step={1}
            allowEmpty={false}
            value={Number(item.slaDias) || CHECKLIST_SLA_MIN}
            disabled={saving || editing}
            onChange={(_event, { value }) => onSlaChange(item, value)}
          />

          <Checkbox
            id={`config-requer-anexo-${item.id}`}
            labelText="Exige anexo"
            checked={item.requerAnexo}
            disabled={saving || editing}
            onChange={(_event, { checked }) =>
              onToggleAnexo(item, checked)
            }
          />
        </div>
      </div>

      <div className="config-list__actions">
        {editing ? (
          <>
            <IconButton
              label="Salvar alteração"
              kind="ghost"
              size="sm"
              disabled={saving}
              onClick={onCommitEdit}
            >
              <Checkmark />
            </IconButton>
            <IconButton
              label="Cancelar edição"
              kind="ghost"
              size="sm"
              disabled={saving}
              onClick={onCancelEdit}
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
              onClick={() => onStartEdit(item)}
            >
              <Edit />
            </IconButton>
            <IconButton
              label={`Remover ${item.label}`}
              kind="ghost"
              size="sm"
              disabled={saving}
              onClick={() => onRemove(item)}
            >
              <TrashCan />
            </IconButton>
          </>
        )}
      </div>
    </li>
  );
}
