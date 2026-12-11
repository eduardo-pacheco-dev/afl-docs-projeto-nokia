import { useState } from 'react';
import {
  InlineNotification,
  Link,
  OverflowMenu,
  OverflowMenuItem,
  Tile,
} from '@carbon/react';
import { OverflowMenuVertical } from '@carbon/icons-react';
import { api } from '../../api';
import { normalizeServiceChecklist } from '../../domain/checklist';
import { buildKanban, type KanbanColumn } from '../../domain/kanban';
import type {
  ChecklistItem,
  ChecklistItemConfig,
  Service,
} from '../../types';
import { dateOnlyToIso, formatDate, getErrorMessage } from '../../utils';
import { exportServices } from '../../utils/excel';
import CriticidadeTag from '../atoms/CriticidadeTag';
import StatusTag from '../atoms/StatusTag';
import ServiceProgress from '../molecules/ServiceProgress';
import ChecklistCompleteModal from './ChecklistCompleteModal';

export interface KanbanBoardProps {
  services: Service[];
  checklist: ChecklistItemConfig[];
  onUpdated: (service: Service) => void;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
}

interface PendingComplete {
  service: Service;
  item: ChecklistItem;
}

/**
 * Visualização em Kanban do catálogo, com uma coluna por etapa do checklist.
 * Cada serviço aparece na sua etapa atual (primeira tarefa não concluída).
 */
export default function KanbanBoard({
  services,
  checklist,
  onUpdated,
  onEdit,
  onDelete,
}: KanbanBoardProps) {
  const [pending, setPending] = useState<PendingComplete | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [exportingColumn, setExportingColumn] = useState('');
  const [exportError, setExportError] = useState('');
  const columns = buildKanban(services, checklist);

  const handleExportColumn = async (column: KanbanColumn) => {
    if (column.services.length === 0 || exportingColumn) {
      return;
    }

    setExportingColumn(column.id);
    setExportError('');

    try {
      const completos = await api.exportar();
      const ids = new Set(column.services.map((service) => service.id));
      const selecionados = completos.filter((service) => ids.has(service.id));

      exportServices(selecionados, checklist);
    } catch (caught) {
      setExportError(
        getErrorMessage(caught, 'Não foi possível exportar a coluna.')
      );
    } finally {
      setExportingColumn('');
    }
  };

  const handleConfirmComplete = async (data: string) => {
    if (!pending || saving) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const updated = await api.atualizarChecklist(
        pending.service.id,
        pending.item.id,
        true,
        dateOnlyToIso(data)
      );

      onUpdated(updated);
      setPending(null);
    } catch (caught) {
      setError(
        getErrorMessage(caught, 'Tente novamente em alguns instantes.')
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    {exportError && (
      <div className="kanban-error">
        <InlineNotification
          kind="error"
          lowContrast
          title="Não foi possível exportar"
          subtitle={exportError}
          onCloseButtonClick={() => setExportError('')}
        />
      </div>
    )}

    <div className="kanban" aria-label="Catálogo em Kanban">
      {columns.map((column) => (
        <section className="kanban-column" key={column.id}>
          <header className="kanban-column__header">
            <h3 className="kanban-column__title">{column.label}</h3>
            <div className="kanban-column__tools">
              <span className="kanban-column__count">
                {column.services.length}
              </span>
              <OverflowMenu
                ariaLabel={`Ações da coluna ${column.label}`}
                iconDescription="Ações da coluna"
                renderIcon={OverflowMenuVertical}
                size="sm"
                flipped
              >
                <OverflowMenuItem
                  itemText={
                    exportingColumn === column.id
                      ? 'Exportando…'
                      : 'Exportar coluna (Excel)'
                  }
                  disabled={
                    column.services.length === 0 ||
                    Boolean(exportingColumn)
                  }
                  onClick={() => {
                    void handleExportColumn(column);
                  }}
                />
              </OverflowMenu>
            </div>
          </header>

          <div className="kanban-column__body">
            {column.services.length === 0 ? (
              <p className="kanban-column__empty">Nenhum serviço.</p>
            ) : (
              column.services.map((service) => {
                const etapaAtual = normalizeServiceChecklist(
                  service.checklist,
                  { checklist }
                ).find((item) => !item.concluido);

                return (
                <Tile className="kanban-card" key={service.id}>
                  <div className="kanban-card__header">
                    <div className="kanban-card__heading">
                      <Link
                        className="kanban-card__title"
                        href={`#/servicos/${encodeURIComponent(service.id)}`}
                        title={service.nome}
                      >
                        {service.nome}
                      </Link>
                      <p className="kanban-card__subtitle">
                        {service.categoria || 'Sem categoria'}
                        {service.projeto ? ` · ${service.projeto}` : ''}
                      </p>
                      <p className="kanban-card__oc">
                        OC: {service.oc || '—'}
                      </p>
                    </div>

                    <OverflowMenu
                      ariaLabel={`Ações de ${service.nome}`}
                      iconDescription="Ações"
                      renderIcon={OverflowMenuVertical}
                      size="sm"
                      flipped
                      autoAlign
                    >
                      {etapaAtual && (
                        <OverflowMenuItem
                          itemText={`Concluir ${etapaAtual.label}`}
                          onClick={() => {
                            setError('');
                            setPending({ service, item: etapaAtual });
                          }}
                        />
                      )}
                      <OverflowMenuItem
                        itemText="Editar"
                        hasDivider={Boolean(etapaAtual)}
                        onClick={() => onEdit(service)}
                      />
                      <OverflowMenuItem
                        itemText="Excluir"
                        isDelete
                        hasDivider
                        onClick={() => onDelete(service)}
                      />
                    </OverflowMenu>
                  </div>

                  <div className="kanban-card__tags">
                    <StatusTag status={service.status} />
                    <CriticidadeTag criticidade={service.criticidade} />
                  </div>

                  <dl className="kanban-card__meta">
                    <div className="kanban-card__field">
                      <dt>Responsável</dt>
                      <dd>{service.responsavel || '—'}</dd>
                    </div>
                    <div className="kanban-card__field">
                      <dt>Atualizado</dt>
                      <dd>{formatDate(service.atualizadoEm)}</dd>
                    </div>
                  </dl>

                  <div className="kanban-card__footer">
                    <span className="kanban-card__progress-label">
                      Progresso
                    </span>
                    <ServiceProgress service={service} />
                  </div>
                </Tile>
                );
              })
            )}
          </div>
        </section>
      ))}
    </div>

    <ChecklistCompleteModal
      open={Boolean(pending)}
      item={pending ? pending.item : null}
      saving={saving}
      error={error}
      onClose={() => {
        setPending(null);
        setError('');
      }}
      onConfirm={handleConfirmComplete}
    />
    </>
  );
}
