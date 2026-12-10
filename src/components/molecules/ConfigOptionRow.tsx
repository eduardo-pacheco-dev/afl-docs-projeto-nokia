import type { DragEvent } from 'react';
import { IconButton, TextInput } from '@carbon/react';
import {
  Checkmark,
  Close,
  Draggable,
  Edit,
  TrashCan,
} from '@carbon/icons-react';
import type { ConfigSection } from '../../domain/configSections';

export interface ConfigOptionRowProps {
  section: ConfigSection;
  value: string;
  index: number;
  usage: number;
  saving: boolean;
  editing: boolean;
  editValue: string;
  editError: string;
  dragging: boolean;
  dragOver: boolean;
  canRemove: boolean;
  onStartEdit: (value: string) => void;
  onRemove: (value: string) => void;
  onEditChange: (value: string) => void;
  onCommitEdit: () => void;
  onCancelEdit: () => void;
  onDragStart: (index: number, event: DragEvent<HTMLLIElement>) => void;
  onDragOver: (index: number, event: DragEvent<HTMLLIElement>) => void;
  onDrop: (index: number, event: DragEvent<HTMLLIElement>) => void;
  onDragEnd: () => void;
}

/**
 * Linha editável e arrastável de uma opção de configuração.
 */
export default function ConfigOptionRow({
  section,
  value,
  index,
  usage,
  saving,
  editing,
  editValue,
  editError,
  dragging,
  dragOver,
  canRemove,
  onStartEdit,
  onRemove,
  onEditChange,
  onCommitEdit,
  onCancelEdit,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: ConfigOptionRowProps) {
  const classes = [
    'config-list__item',
    section.sortable ? 'config-list__item--sortable' : '',
    dragging ? 'config-list__item--dragging' : '',
    dragOver ? 'config-list__item--drag-over' : '',
    editing ? 'config-list__item--editing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li
      className={classes}
      draggable={section.sortable && !saving && !editing}
      onDragStart={
        section.sortable && !editing
          ? (event) => onDragStart(index, event)
          : undefined
      }
      onDragOver={
        section.sortable
          ? (event) => onDragOver(index, event)
          : undefined
      }
      onDrop={
        section.sortable ? (event) => onDrop(index, event) : undefined
      }
      onDragEnd={section.sortable ? onDragEnd : undefined}
    >
      {section.sortable && (
        <span className="config-list__handle" aria-hidden="true">
          <Draggable size={16} />
        </span>
      )}

      {editing ? (
        <TextInput
          className="config-list__edit"
          id={`config-edit-${section.key}`}
          labelText="Editar valor"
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
        <span className="config-list__label">
          {value}
          {usage > 0 && (
            <span className="config-list__usage"> · em uso ({usage})</span>
          )}
        </span>
      )}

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
              label={`Editar ${value}`}
              kind="ghost"
              size="sm"
              disabled={saving}
              onClick={() => onStartEdit(value)}
            >
              <Edit />
            </IconButton>
            <IconButton
              label={`Remover ${value}`}
              kind="ghost"
              size="sm"
              disabled={saving || !canRemove}
              onClick={() => onRemove(value)}
            >
              <TrashCan />
            </IconButton>
          </>
        )}
      </div>
    </li>
  );
}
