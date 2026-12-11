import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download } from '@carbon/icons-react';
import {
  Button,
  Column,
  DataTableSkeleton,
  Grid,
  InlineNotification,
  Link,
  MultiSelect,
  PageHeader,
  Pagination,
  Search,
  Select,
  SelectItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
  TextInput,
} from '@carbon/react';
import { api } from '../api';
import type { AppConfig, ChecklistItemConfig, Service } from '../types';
import { buildActivities, type ActivityRow } from '../domain/activities';
import { exportActivities } from '../utils/excel';
import {
  addDaysIso,
  formatDateOnly,
  formatDateTime,
  getErrorMessage,
  normalizeSearch,
  pad2,
  todayIso,
} from '../utils';

export interface ActivitiesPageProps {
  config: AppConfig;
}

type ActivityFilter = 'todas' | 'concluidas' | 'pendentes';
type PeriodFilter =
  | 'todas'
  | 'hoje'
  | '7'
  | '30'
  | 'mes'
  | 'personalizado';
type SortKey =
  | 'servico'
  | 'classificacao'
  | 'etapa'
  | 'situacao'
  | 'conclusao'
  | 'inicio'
  | 'fim';
type SortDirection = 'asc' | 'desc';

const PAGE_SIZES = [5, 10, 20, 50];

const COLUMNS: { key: SortKey; header: string }[] = [
  { key: 'servico', header: 'Serviço' },
  { key: 'classificacao', header: 'Classificação' },
  { key: 'etapa', header: 'Etapa' },
  { key: 'situacao', header: 'Situação' },
  { key: 'conclusao', header: 'Data' },
  { key: 'inicio', header: 'Início previsto' },
  { key: 'fim', header: 'Fim previsto' },
];

function conclusionDate(row: ActivityRow): string {
  if (!row.concluido || !row.concluidoEm) {
    return '';
  }

  const data = new Date(row.concluidoEm);

  if (Number.isNaN(data.getTime())) {
    return '';
  }

  return `${data.getFullYear()}-${pad2(data.getMonth() + 1)}-${pad2(
    data.getDate()
  )}`;
}

function periodRange(
  period: PeriodFilter,
  from: string,
  to: string
): { start: string; end: string } | null {
  const hoje = todayIso();

  switch (period) {
    case 'hoje':
      return { start: hoje, end: hoje };
    case '7':
      return { start: addDaysIso(hoje, -6), end: hoje };
    case '30':
      return { start: addDaysIso(hoje, -29), end: hoje };
    case 'mes':
      return { start: `${hoje.slice(0, 7)}-01`, end: hoje };
    case 'personalizado':
      return { start: from, end: to };
    default:
      return null;
  }
}

function situacaoRank(row: ActivityRow): number {
  if (row.concluido) {
    return 0;
  }
  if (row.atrasada) {
    return 1;
  }

  return 2;
}

function sortValue(row: ActivityRow, key: SortKey): string | number {
  switch (key) {
    case 'servico':
      return row.servicoNome.toLocaleLowerCase('pt-BR');
    case 'classificacao':
      return `${row.categoria} ${row.projeto}`.toLocaleLowerCase('pt-BR');
    case 'etapa':
      return row.tarefaLabel.toLocaleLowerCase('pt-BR');
    case 'situacao':
      return situacaoRank(row);
    case 'conclusao':
      return row.concluidoEm || '';
    case 'inicio':
      return row.planejadoInicio || '';
    case 'fim':
      return row.planejadoFim || '';
  }
}

function SituationTag({ row }: { row: ActivityRow }) {
  if (row.kind === 'anexo') {
    return (
      <Tag type="blue" size="sm">
        Anexo
      </Tag>
    );
  }
  if (row.concluido) {
    return (
      <Tag type="green" size="sm">
        Concluída
      </Tag>
    );
  }
  if (row.atrasada) {
    return (
      <Tag type="red" size="sm">
        Atrasada
      </Tag>
    );
  }

  return (
    <Tag type="gray" size="sm">
      Pendente
    </Tag>
  );
}

/**
 * Página de atividades: movimentações do checklist de todos os serviços.
 */
export default function ActivitiesPage({ config }: ActivitiesPageProps) {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ActivityFilter>('todas');
  const [stages, setStages] = useState<ChecklistItemConfig[]>([]);
  const [period, setPeriod] = useState<PeriodFilter>('todas');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDirection }>({
    key: 'conclusao',
    dir: 'desc',
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      setServices(await api.exportar());
    } catch (caught) {
      setLoadError(
        getErrorMessage(caught, 'Não foi possível carregar as atividades.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo(
    () => buildActivities(services, config.checklist),
    [services, config.checklist]
  );

  const filtered = useMemo(() => {
    const termo = normalizeSearch(search);
    const etapas = new Set(stages.map((stage) => stage.id));
    const intervalo = periodRange(period, fromDate, toDate);

    return rows.filter((row) => {
      if (filter === 'concluidas' && !row.concluido) {
        return false;
      }
      if (filter === 'pendentes' && row.concluido) {
        return false;
      }
      if (etapas.size > 0 && !etapas.has(row.tarefa)) {
        return false;
      }
      if (intervalo) {
        const data = conclusionDate(row);

        if (!data) {
          return false;
        }
        if (intervalo.start && data < intervalo.start) {
          return false;
        }
        if (intervalo.end && data > intervalo.end) {
          return false;
        }
      }
      if (!termo) {
        return true;
      }

      return normalizeSearch(
        `${row.servicoNome} ${row.tarefaLabel} ${row.categoria} ${row.projeto}`
      ).includes(termo);
    });
  }, [rows, filter, search, stages, period, fromDate, toDate]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const valorA = sortValue(a, sort.key);
      const valorB = sortValue(b, sort.key);
      const comparacao =
        typeof valorA === 'number' && typeof valorB === 'number'
          ? valorA - valorB
          : String(valorA).localeCompare(String(valorB), 'pt-BR');

      return sort.dir === 'asc' ? comparacao : -comparacao;
    });
  }, [filtered, sort]);

  useEffect(() => {
    setPage(1);
  }, [search, filter, sort, stages, period, fromDate, toDate]);

  const hasFilters =
    search.trim().length > 0 ||
    filter !== 'todas' ||
    stages.length > 0 ||
    period !== 'todas';

  const clearFilters = () => {
    setSearch('');
    setFilter('todas');
    setStages([]);
    setPeriod('todas');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const pagedRows = sorted.slice(pageStart, pageStart + pageSize);

  const handleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  return (
    <>
      <PageHeader>
        <PageHeader.Content
          title="Atividades"
          pageActions={
            <Button
              className="page-header-action"
              kind="secondary"
              renderIcon={Download}
              disabled={sorted.length === 0}
              onClick={() => exportActivities(sorted)}
            >
              Exportar Excel
            </Button>
          }
        >
          <PageHeader.ContentText subtitle="Movimentações do checklist dos serviços, com datas de conclusão e prazos planejados." />
        </PageHeader.Content>
      </PageHeader>

      <Grid className="app-grid">
        <Column sm={4} md={8} lg={16}>
          <div className="services-panel" aria-label="Atividades do checklist">
            <div className="services-panel__header">
              <h2 className="services-panel__title">Movimentações</h2>
              <p className="services-panel__description">
                {`${filtered.length} ${
                  filtered.length === 1 ? 'movimentação' : 'movimentações'
                }`}
              </p>
            </div>

            <div className="activities-toolbar">
              <Search
                id="busca-atividades"
                labelText="Buscar atividades"
                placeholder="Buscar por serviço, etapa ou classificação"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onClear={() => setSearch('')}
                closeButtonLabelText="Limpar busca"
              />

              <MultiSelect
                id="filtro-etapas"
                className="activities-filter"
                titleText="Etapas"
                label={
                  stages.length > 0
                    ? `${stages.length} etapa(s) selecionada(s)`
                    : 'Todas as etapas'
                }
                items={config.checklist}
                itemToString={(item) => (item ? item.label : '')}
                selectedItems={stages}
                onChange={({ selectedItems }) =>
                  setStages(selectedItems || [])
                }
                size="sm"
              />

              <Select
                id="filtro-atividades"
                className="status-filter"
                labelText="Filtrar atividades"
                hideLabel
                inline
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as ActivityFilter)
                }
              >
                <SelectItem value="todas" text="Todas" />
                <SelectItem value="concluidas" text="Concluídas" />
                <SelectItem value="pendentes" text="Pendentes" />
              </Select>

              <Select
                id="filtro-periodo"
                className="activities-filter"
                labelText="Período"
                hideLabel
                inline
                value={period}
                onChange={(event) =>
                  setPeriod(event.target.value as PeriodFilter)
                }
              >
                <SelectItem value="todas" text="Todo o período" />
                <SelectItem value="hoje" text="Hoje" />
                <SelectItem value="7" text="Últimos 7 dias" />
                <SelectItem value="30" text="Últimos 30 dias" />
                <SelectItem value="mes" text="Este mês" />
                <SelectItem value="personalizado" text="Personalizado" />
              </Select>

              {period === 'personalizado' && (
                <>
                  <TextInput
                    id="atividades-data-de"
                    className="activities-filter"
                    type="date"
                    labelText="De"
                    value={fromDate}
                    onChange={(event) => setFromDate(event.target.value)}
                    size="sm"
                  />
                  <TextInput
                    id="atividades-data-ate"
                    className="activities-filter"
                    type="date"
                    labelText="Até"
                    value={toDate}
                    onChange={(event) => setToDate(event.target.value)}
                    size="sm"
                  />
                </>
              )}

              {hasFilters && (
                <Button kind="ghost" size="sm" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              )}
            </div>

            {loadError && (
              <div className="app-notice">
                <InlineNotification
                  kind="error"
                  lowContrast
                  title="Não foi possível carregar as atividades"
                  subtitle={loadError}
                  hideCloseButton
                />
                <Button
                  className="retry-button"
                  kind="tertiary"
                  size="sm"
                  onClick={() => {
                    void load();
                  }}
                >
                  Tentar novamente
                </Button>
              </div>
            )}

            {loading && services.length === 0 ? (
              <DataTableSkeleton
                columnCount={COLUMNS.length}
                rowCount={8}
                showHeader
                showToolbar={false}
              />
            ) : (
              <>
                <Table aria-label="Atividades do checklist">
                  <TableHead>
                    <TableRow>
                      {COLUMNS.map((column) => (
                        <TableHeader
                          key={column.key}
                          isSortable
                          sortDirection={
                            sort.key === column.key
                              ? sort.dir === 'asc'
                                ? 'ASC'
                                : 'DESC'
                              : 'NONE'
                          }
                          onClick={() => handleSort(column.key)}
                        >
                          {column.header}
                        </TableHeader>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pagedRows.map((row) => (
                      <TableRow key={row.key}>
                        <TableCell>
                          <Link
                            className="service-name"
                            href={`#/servicos/${encodeURIComponent(
                              row.servicoId
                            )}`}
                          >
                            {row.servicoNome}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div className="service-classification">
                            <span>{row.categoria || '—'}</span>
                            <span className="service-classification__project">
                              Projeto: {row.projeto || '—'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {row.url ? (
                            <Link
                              href={row.url}
                              target="_blank"
                              rel="noreferrer"
                              title={row.tarefaLabel}
                            >
                              {row.tarefaLabel}
                            </Link>
                          ) : (
                            row.tarefaLabel
                          )}
                        </TableCell>
                        <TableCell>
                          <SituationTag row={row} />
                        </TableCell>
                        <TableCell>
                          {row.concluido
                            ? formatDateTime(row.concluidoEm)
                            : '—'}
                        </TableCell>
                        <TableCell>
                          {formatDateOnly(row.planejadoInicio)}
                        </TableCell>
                        <TableCell>
                          {formatDateOnly(row.planejadoFim)}
                        </TableCell>
                      </TableRow>
                    ))}

                    {sorted.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={COLUMNS.length}>
                          <p className="activities-empty">
                            Nenhuma movimentação encontrada.
                          </p>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>

                {sorted.length > 0 && (
                  <Pagination
                    className="services-pagination"
                    page={currentPage}
                    pageSize={pageSize}
                    pageSizes={PAGE_SIZES}
                    totalItems={sorted.length}
                    onChange={({
                      page: nextPage,
                      pageSize: nextPageSize,
                    }) => {
                      setPage(nextPage);
                      setPageSize(nextPageSize);
                    }}
                    backwardText="Página anterior"
                    forwardText="Próxima página"
                    itemsPerPageText="Itens por página"
                    itemRangeText={(min, max, total) =>
                      `${min}–${max} de ${total} itens`
                    }
                    pageRangeText={(_current, total) =>
                      `de ${total} ${total === 1 ? 'página' : 'páginas'}`
                    }
                    pageSelectLabelText={(total) =>
                      `Página de ${total} ${
                        total === 1 ? 'página' : 'páginas'
                      }`
                    }
                  />
                )}
              </>
            )}
          </div>
        </Column>
      </Grid>
    </>
  );
}
