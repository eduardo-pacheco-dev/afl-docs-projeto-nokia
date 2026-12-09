import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Column,
  IconButton,
  InlineLoading,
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
import ChecklistConfigCard from './ChecklistConfigCard.jsx';

const SECTIONS = [
  {
    key: 'categorias',
    title: 'Categorias',
    description: 'Opções usadas para classificar os serviços.',
    field: 'categoria',
    addLabel: 'Nova categoria',
    placeholder: 'Ex.: Observabilidade',
    sortable: true,
    blockRemoval: true,
    requiredOption: true,
  },
  {
    key: 'status',
    title: 'Status',
    description: 'Estados disponíveis para o ciclo de vida do serviço.',
    field: 'status',
    addLabel: 'Novo status',
    placeholder: 'Ex.: Suspenso',
    sortable: true,
    blockRemoval: true,
    requiredOption: true,
  },
  {
    key: 'criticidades',
    title: 'Criticidades',
    description: 'Níveis de criticidade exibidos no catálogo.',
    field: 'criticidade',
    addLabel: 'Nova criticidade',
    placeholder: 'Ex.: Muito alta',
    sortable: true,
    blockRemoval: true,
    requiredOption: true,
  },
  {
    key: 'projetos',
    title: 'Projetos',
    description: 'Projetos disponíveis para associação aos serviços.',
    field: 'projeto',
    addLabel: 'Novo projeto',
    placeholder: 'Ex.: Projeto Nokia 2026',
    sortable: true,
    blockRemoval: true,
    requiredOption: false,
  },
  {
    key: 'responsaveis',
    title: 'Responsáveis',
    description: 'Sugestões para o responsável geral do serviço.',
    field: 'responsavel',
    addLabel: 'Novo responsável',
    placeholder: 'Ex.: Time de Plataforma',
    sortable: true,
    blockRemoval: false,
    requiredOption: false,
  },
  {
    key: 'responsaveisTecnicos',
    title: 'Responsáveis técnicos',
    description: 'Sugestões para o responsável técnico.',
    field: 'responsavelTecnico',
    addLabel: 'Novo responsável técnico',
    placeholder: 'Ex.: Carlos Mendes',
    sortable: true,
    blockRemoval: false,
    requiredOption: false,
  },
  {
    key: 'responsaveisAnalistas',
    title: 'Responsáveis analistas',
    description: 'Sugestões para o responsável analista.',
    field: 'responsavelAnalista',
    addLabel: 'Novo responsável analista',
    placeholder: 'Ex.: Ana Souza',
    sortable: true,
    blockRemoval: false,
    requiredOption: false,
  },
];

function ConfigGroupHeader({ title, description }) {
  return (
    <Column sm={4} md={8} lg={16}>
      <div className="config-group">
        <h2 className="config-group__title">{title}</h2>
        <p className="config-group__description">{description}</p>
      </div>
    </Column>
  );
}

function cloneConfig(config) {
  return {
    categorias: [...(config.categorias || [])],
    status: [...(config.status || [])],
    criticidades: [...(config.criticidades || [])],
    projetos: [...(config.projetos || [])],
    responsaveis: [...(config.responsaveis || [])],
    responsaveisTecnicos: [...(config.responsaveisTecnicos || [])],
    responsaveisAnalistas: [...(config.responsaveisAnalistas || [])],
    checklist: (config.checklist || []).map((item) => ({ ...item })),
  };
}

function emptyInputs() {
  return {
    categorias: '',
    status: '',
    criticidades: '',
    projetos: '',
    responsaveis: '',
    responsaveisTecnicos: '',
    responsaveisAnalistas: '',
  };
}

/**
 * Página de configuração das opções utilizadas pelo catálogo.
 */
export default function ConfigurationPage({ config, services, onSave }) {
  const [draft, setDraft] = useState(() => cloneConfig(config));
  const [inputs, setInputs] = useState(emptyInputs);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverItem, setDragOverItem] = useState(null);
  const draggedItemRef = useRef(null);
  const [editing, setEditing] = useState(null);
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

  const countInUse = (section, value) =>
    services.filter((service) => service[section.field] === value).length;

  const addValue = (section) => {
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

    const duplicado = draft[section.key].some(
      (item) => item.toLocaleLowerCase('pt-BR') === value.toLocaleLowerCase('pt-BR')
    );

    if (duplicado) {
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

  const reorderValue = (section, fromIndex, toIndex) => {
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

  const handleDragStart = (section, index, event) => {
    draggedItemRef.current = { sectionKey: section.key, index };
    setDraggedItem({ sectionKey: section.key, index });
    setDragOverItem(null);

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
    }
  };

  const handleDragOver = (section, index, event) => {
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

  const handleDrop = (section, index, event) => {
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

  const startEdit = (section, value) => {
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
    const section = SECTIONS.find(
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

    const duplicado = draft[section.key].some(
      (item) =>
        item !== editing.original &&
        item.toLocaleLowerCase('pt-BR') === value.toLocaleLowerCase('pt-BR')
    );

    if (duplicado) {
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

  const removeValue = (section, value) => {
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
      setInputs(emptyInputs());
      setFeedback({
        kind: 'success',
        title: 'Configurações salvas',
        subtitle: 'As opções já estão disponíveis no cadastro de serviços.',
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível salvar',
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em instantes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(cloneConfig(config));
    setInputs(emptyInputs());
    setEditing(null);
    setEditError('');
    setFeedback(null);
  };

  return (
    <>
      {feedback && (
        <Column sm={4} md={8} lg={16}>
          <div className="config-feedback">
            <InlineNotification
              kind={feedback.kind}
              lowContrast
              title={feedback.title}
              subtitle={feedback.subtitle}
              onCloseButtonClick={() => setFeedback(null)}
            />
          </div>
        </Column>
      )}

      {SECTIONS.map((section, index) => (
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
          <Column
            sm={4}
            md={8}
            lg={4}
          >
          <Tile className="config-card">
            <h2 className="config-card__title">{section.title}</h2>
            <p className="config-card__description">{section.description}</p>

            <ul className="config-list">
              {draft[section.key].map((value, index) => {
                const emUso = countInUse(section, value);
                const arrastando =
                  draggedItem &&
                  draggedItem.sectionKey === section.key &&
                  draggedItem.index === index;
                const sobre =
                  dragOverItem &&
                  dragOverItem.sectionKey === section.key &&
                  dragOverItem.index === index;
                const editando =
                  editing &&
                  editing.sectionKey === section.key &&
                  editing.original === value;

                return (
                  <li
                    key={value}
                    className={[
                      'config-list__item',
                      section.sortable ? 'config-list__item--sortable' : '',
                      arrastando ? 'config-list__item--dragging' : '',
                      sobre ? 'config-list__item--drag-over' : '',
                      editando ? 'config-list__item--editing' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    draggable={section.sortable && !saving && !editando}
                    onDragStart={
                      section.sortable && !editando
                        ? (event) => handleDragStart(section, index, event)
                        : undefined
                    }
                    onDragOver={
                      section.sortable
                        ? (event) => handleDragOver(section, index, event)
                        : undefined
                    }
                    onDrop={
                      section.sortable
                        ? (event) => handleDrop(section, index, event)
                        : undefined
                    }
                    onDragEnd={section.sortable ? handleDragEnd : undefined}
                  >
                    {section.sortable && (
                      <span className="config-list__handle" aria-hidden="true">
                        <Draggable size={16} />
                      </span>
                    )}

                    {editando ? (
                      <TextInput
                        className="config-list__edit"
                        id={`config-edit-${section.key}`}
                        labelText="Editar valor"
                        hideLabel
                        size="sm"
                        autoFocus
                        value={editing.value}
                        onFocus={(event) => event.target.select()}
                        onClick={(event) => event.target.select()}
                        onChange={(event) => {
                          setEditing((current) => ({
                            ...current,
                            value: event.target.value,
                          }));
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
                      <span className="config-list__label">
                        {value}
                        {emUso > 0 && (
                          <span className="config-list__usage">
                            {' '}
                            · em uso ({emUso})
                          </span>
                        )}
                      </span>
                    )}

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
                            label={`Editar ${value}`}
                            kind="ghost"
                            size="sm"
                            disabled={saving}
                            onClick={() => startEdit(section, value)}
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            label={`Remover ${value}`}
                            kind="ghost"
                            size="sm"
                            disabled={
                              saving ||
                              (section.requiredOption &&
                                draft[section.key].length <= 1)
                            }
                            onClick={() => removeValue(section, value)}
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
              {section.sortable &&
                'Arraste os itens para definir a ordem. '}
              {draft[section.key].length === 0
                ? 'Nenhuma opção configurada.'
                : section.blockRemoval
                  ? section.requiredOption && draft[section.key].length === 1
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
