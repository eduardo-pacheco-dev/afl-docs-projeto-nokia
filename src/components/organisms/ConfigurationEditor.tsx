import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import {
  Button,
  Column,
  InlineLoading,
  TextInput,
  Tile,
} from '@carbon/react';
import { Add } from '@carbon/icons-react';
import {
  countConfigUsage,
} from '../../domain/catalog';
import {
  cloneConfig,
  emptyConfigInputs,
  hasDuplicateOption,
} from '../../domain/config';
import { CONFIG_SECTIONS } from '../../domain/configSections';
import type { ConfigSection } from '../../domain/configSections';
import type {
  AppConfig,
  ConfigInputs,
  ConfigListKey,
  Feedback,
  Service,
} from '../../types';
import { getErrorMessage } from '../../utils';
import FeedbackNotice from '../atoms/FeedbackNotice';
import ConfigOptionRow from '../molecules/ConfigOptionRow';
import ChecklistConfigCard from './ChecklistConfigCard';

interface EditingState {
  sectionKey: ConfigListKey;
  original: string;
  value: string;
}

interface DraggedState {
  sectionKey: ConfigListKey;
  index: number;
}

function ConfigGroupHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Column sm={4} md={8} lg={16}>
      <div className="config-group">
        <h2 className="config-group__title">{title}</h2>
        <p className="config-group__description">{description}</p>
      </div>
    </Column>
  );
}

export interface ConfigurationEditorProps {
  config: AppConfig;
  services: Service[];
  onSave: (config: AppConfig) => Promise<AppConfig>;
}

/**
 * Editor das opções utilizadas pelo catálogo e pelo checklist.
 */
export default function ConfigurationEditor({
  config,
  services,
  onSave,
}: ConfigurationEditorProps) {
  const [draft, setDraft] = useState<AppConfig>(() => cloneConfig(config));
  const [inputs, setInputs] = useState<ConfigInputs>(emptyConfigInputs);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [draggedItem, setDraggedItem] = useState<DraggedState | null>(null);
  const [dragOverItem, setDragOverItem] = useState<DraggedState | null>(null);
  const draggedItemRef = useRef<DraggedState | null>(null);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    setDraft(cloneConfig(config));
    setEditing(null);
    setEditError('');
  }, [config]);

  const hasChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(config),
    [draft, config]
  );

  const countInUse = (section: ConfigSection, value: string) =>
    countConfigUsage(services, section.key, value);

  const addValue = (section: ConfigSection) => {
    const value = (inputs[section.key] || '').trim();

    if (!value) {
      setFeedback({
        kind: 'error',
        title: 'Informe um valor',
        subtitle: `Digite uma opção para ${section.title.toLowerCase()}.`,
      });
      return;
    }

    if (value.length > 80) {
      setFeedback({
        kind: 'error',
        title: 'Valor muito longo',
        subtitle: 'Use no máximo 80 caracteres.',
      });
      return;
    }

    if (hasDuplicateOption(draft[section.key], value)) {
      setFeedback({
        kind: 'error',
        title: 'Opção duplicada',
        subtitle: `"${value}" já existe em ${section.title}.`,
      });
      return;
    }

    setDraft((current) => ({
      ...current,
      [section.key]: [...current[section.key], value],
    }));
    setInputs((current) => ({ ...current, [section.key]: '' }));
    setFeedback(null);
  };

  const reorderValue = (
    section: ConfigSection,
    fromIndex: number,
    toIndex: number
  ) => {
    if (fromIndex === toIndex) {
      return;
    }

    setDraft((current) => {
      const values = [...current[section.key]];
      const [moved] = values.splice(fromIndex, 1);
      values.splice(toIndex, 0, moved);

      return { ...current, [section.key]: values };
    });
    setFeedback(null);
  };

  const handleDragStart = (
    section: ConfigSection,
    index: number,
    event: DragEvent<HTMLLIElement>
  ) => {
    const dragged: DraggedState = { sectionKey: section.key, index };

    draggedItemRef.current = dragged;
    setDraggedItem(dragged);
    setDragOverItem(null);

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
    }
  };

  const handleDragOver = (
    section: ConfigSection,
    index: number,
    event: DragEvent<HTMLLIElement>
  ) => {
    const dragged = draggedItemRef.current;

    if (!dragged || dragged.sectionKey !== section.key) {
      return;
    }

    event.preventDefault();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }

    setDragOverItem({ sectionKey: section.key, index });
  };

  const handleDrop = (
    section: ConfigSection,
    index: number,
    event: DragEvent<HTMLLIElement>
  ) => {
    event.preventDefault();

    const dragged = draggedItemRef.current;

    if (dragged && dragged.sectionKey === section.key) {
      reorderValue(section, dragged.index, index);
    }

    draggedItemRef.current = null;
    setDraggedItem(null);
    setDragOverItem(null);
  };

  const handleDragEnd = () => {
    draggedItemRef.current = null;
    setDraggedItem(null);
    setDragOverItem(null);
  };

  const startEdit = (section: ConfigSection, value: string) => {
    if (saving) {
      return;
    }

    const emUso = countInUse(section, value);

    if (section.blockRemoval && emUso > 0) {
      setFeedback({
        kind: 'error',
        title: 'Opção em uso',
        subtitle: `"${value}" está sendo usado por ${emUso} ${
          emUso === 1 ? 'serviço' : 'serviços'
        }. Altere esses serviços antes de editar a opção.`,
      });
      return;
    }

    setEditing({ sectionKey: section.key, original: value, value });
    setEditError('');
    setFeedback(null);
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditError('');
  };

  const commitEdit = () => {
    if (!editing) {
      return;
    }

    const value = editing.value.trim();
    const section = CONFIG_SECTIONS.find(
      (item) => item.key === editing.sectionKey
    );

    if (!section) {
      cancelEdit();
      return;
    }

    if (!value) {
      setEditError('Informe um valor.');
      return;
    }

    if (value.length > 80) {
      setEditError('Use no máximo 80 caracteres.');
      return;
    }

    if (hasDuplicateOption(draft[section.key], value, editing.original)) {
      setEditError(`"${value}" já existe em ${section.title}.`);
      return;
    }

    const emUso = countInUse(section, editing.original);

    if (section.blockRemoval && emUso > 0) {
      setEditError('Altere os serviços que usam esta opção antes de editá-la.');
      return;
    }

    if (value === editing.original) {
      cancelEdit();
      return;
    }

    setDraft((current) => ({
      ...current,
      [section.key]: current[section.key].map((item) =>
        item === editing.original ? value : item
      ),
    }));
    setEditing(null);
    setEditError('');
    setFeedback(null);
  };

  const removeValue = (section: ConfigSection, value: string) => {
    const emUso = countInUse(section, value);

    if (section.blockRemoval && emUso > 0) {
      setFeedback({
        kind: 'error',
        title: 'Opção em uso',
        subtitle: `"${value}" está sendo usado por ${emUso} ${
          emUso === 1 ? 'serviço' : 'serviços'
        }. Altere esses serviços antes de remover a opção.`,
      });
      return;
    }

    if (section.requiredOption && draft[section.key].length <= 1) {
      setFeedback({
        kind: 'error',
        title: 'Mantenha pelo menos uma opção',
        subtitle: `${section.title} precisa ter ao menos um valor disponível.`,
      });
      return;
    }

    setDraft((current) => ({
      ...current,
      [section.key]: current[section.key].filter((item) => item !== value),
    }));
    setFeedback(null);
  };

  const handleSave = async () => {
    if (!hasChanges || saving || editing) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const saved = await onSave(draft);
      setDraft(cloneConfig(saved));
      setInputs(emptyConfigInputs());
      setFeedback({
        kind: 'success',
        title: 'Configurações salvas',
        subtitle: 'As opções já estão disponíveis no cadastro de serviços.',
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível salvar',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em instantes.'
        ),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(cloneConfig(config));
    setInputs(emptyConfigInputs());
    setEditing(null);
    setEditError('');
    setFeedback(null);
  };

  return (
    <>
      {feedback && (
        <Column sm={4} md={8} lg={16}>
          <div className="config-feedback">
            <FeedbackNotice
              feedback={feedback}
              onClose={() => setFeedback(null)}
            />
          </div>
        </Column>
      )}

      {CONFIG_SECTIONS.map((section, index) => (
        <Fragment key={section.key}>
          {index === 0 && (
            <ConfigGroupHeader
              title="Classificação e catálogo"
              description="Categorias, status, criticidades e projetos usados para organizar os serviços."
            />
          )}
          {index === 4 && (
            <ConfigGroupHeader
              title="Responsáveis"
              description="Sugestões de pessoas e times usadas no preenchimento do cadastro."
            />
          )}
          <Column sm={4} md={8} lg={4}>
            <Tile className="config-card">
              <h2 className="config-card__title">{section.title}</h2>
              <p className="config-card__description">
                {section.description}
              </p>

              <ul className="config-list">
                {draft[section.key].map((value, valueIndex) => {
                  const emUso = countInUse(section, value);
                  const arrastando =
                    draggedItem &&
                    draggedItem.sectionKey === section.key &&
                    draggedItem.index === valueIndex;
                  const sobre =
                    dragOverItem &&
                    dragOverItem.sectionKey === section.key &&
                    dragOverItem.index === valueIndex;
                  const editando =
                    editing &&
                    editing.sectionKey === section.key &&
                    editing.original === value;

                  return (
                    <ConfigOptionRow
                      key={value}
                      section={section}
                      value={value}
                      index={valueIndex}
                      usage={emUso}
                      saving={saving}
                      editing={Boolean(editando)}
                      editValue={editing ? editing.value : ''}
                      editError={editError}
                      dragging={Boolean(arrastando)}
                      dragOver={Boolean(sobre)}
                      canRemove={
                        !(
                          section.requiredOption &&
                          draft[section.key].length <= 1
                        )
                      }
                      onStartEdit={(current) =>
                        startEdit(section, current)
                      }
                      onRemove={(current) => removeValue(section, current)}
                      onEditChange={(next) => {
                        setEditing((current) =>
                          current ? { ...current, value: next } : current
                        );
                        setEditError('');
                      }}
                      onCommitEdit={commitEdit}
                      onCancelEdit={cancelEdit}
                      onDragStart={(current, event) =>
                        handleDragStart(section, current, event)
                      }
                      onDragOver={(current, event) =>
                        handleDragOver(section, current, event)
                      }
                      onDrop={(current, event) =>
                        handleDrop(section, current, event)
                      }
                      onDragEnd={handleDragEnd}
                    />
                  );
                })}
              </ul>

              <p className="config-hint">
                {section.sortable &&
                  'Arraste os itens para definir a ordem. '}
                {draft[section.key].length === 0
                  ? 'Nenhuma opção configurada.'
                  : section.blockRemoval
                    ? section.requiredOption &&
                      draft[section.key].length === 1
                      ? 'Mantenha pelo menos uma opção.'
                      : 'Opções em uso por serviços não podem ser removidas.'
                    : 'Sugestões do formulário; remover não altera serviços existentes.'}
              </p>

              <form
                className="config-add"
                onSubmit={(event) => {
                  event.preventDefault();
                  addValue(section);
                }}
              >
                <TextInput
                  id={`config-add-${section.key}`}
                  labelText={section.addLabel}
                  placeholder={section.placeholder}
                  value={inputs[section.key]}
                  onChange={(event) =>
                    setInputs((current) => ({
                      ...current,
                      [section.key]: event.target.value,
                    }))
                  }
                  maxLength={80}
                  size="sm"
                  disabled={saving}
                />
                <Button
                  type="submit"
                  kind="tertiary"
                  size="sm"
                  renderIcon={Add}
                  disabled={saving}
                >
                  Adicionar
                </Button>
              </form>
            </Tile>
          </Column>
        </Fragment>
      ))}

      <ConfigGroupHeader
        title="Checklist"
        description="Tarefas exibidas na timeline de cada serviço, com ordem e exigência de anexo."
      />

      <Column sm={4} md={8} lg={8}>
        <ChecklistConfigCard
          items={draft.checklist}
          saving={saving}
          onChange={(checklist) =>
            setDraft((current) => ({ ...current, checklist }))
          }
        />
      </Column>

      <Column sm={4} md={8} lg={16}>
        <div className="config-actions">
          {saving && (
            <InlineLoading
              className="config-saving"
              description="Salvando configurações..."
              status="active"
            />
          )}
          {hasChanges && !saving && (
            <span className="config-unsaved">Alterações não salvas</span>
          )}
          <Button
            kind="secondary"
            onClick={handleDiscard}
            disabled={(!hasChanges && !editing) || saving}
          >
            Descartar
          </Button>
          <Button
            kind="primary"
            onClick={handleSave}
            disabled={!hasChanges || saving || Boolean(editing)}
          >
            Salvar configurações
          </Button>
        </div>
      </Column>
    </>
  );
}
