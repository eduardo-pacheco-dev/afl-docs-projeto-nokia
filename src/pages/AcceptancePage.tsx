import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Column,
  DataTableSkeleton,
  Grid,
  InlineNotification,
  Link,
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
} from '@carbon/react';
import { Download } from '@carbon/icons-react';
import { api } from '../api';
import type { AppConfig, Service } from '../types';
import { acceptanceSummary } from '../domain/acceptance';
import { getErrorMessage, normalizeSearch } from '../utils';
import { exportAcceptance } from '../utils/excel';

export interface AcceptancePageProps {
  config: AppConfig;
}

type AcceptanceFilter = 'todas' | 'concluidas' | 'pendentes';

const PAGE_SIZES = [5, 10, 20, 50];

const COLUMNS = [
  { key: 'aflCode', header: 'AFL Code' },
  { key: 'servico', header: 'Serviço' },
  { key: 'site', header: 'Site Id' },
  { key: 'tarefas', header: 'Tarefas' },
  { key: 'situacao', header: 'Aceitação' },
];

function sortValue(service: Service, key: string): string | number {
  const resumo = acceptanceSummary(service);

  switch (key) {
    case 'aflCode':
      return (service.aflCode || '\uffff').toLocaleLowerCase('pt-BR');
    case 'servico':
      return service.nome.toLocaleLowerCase('pt-BR');
    case 'site':
      return (service.siteId || '\uffff').toLocaleLowerCase('pt-BR');
    case 'tarefas':
      return resumo.total > 0 ? resumo.concluidas / resumo.total : 0;
    case 'situacao':
      return resumo.aceito ? 0 : 1;
    default:
      return '';
  }
}

/**
 * Página de aceitação: mostra quais serviços têm todas as tarefas do checklist
 * concluídas, com o status de cada tarefa.
 */
export default function AcceptancePage({ config }: AcceptancePageProps) {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<AcceptanceFilter>('todas');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({
    key: 'situacao',
    dir: 'asc',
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
        getErrorMessage(caught, 'Não foi possível carregar a aceitação.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const termo = normalizeSearch(search);

    return services.filter((service) => {
      const resumo = acceptanceSummary(service);

      if (filter === 'concluidas' && !resumo.aceito) {
        return false;
      }
      if (filter === 'pendentes' && resumo.aceito) {
        return false;
      }
      if (!termo) {
        return true;
      }

      return normalizeSearch(
        `${service.nome} ${service.aflCode} ${service.siteId} ${service.endId} ${service.projeto} ${service.rom}`
      ).includes(termo);
    });
  }, [services, filter, search]);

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
  }, [search, filter, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const pagedRows = sorted.slice(pageStart, pageStart + pageSize);

  const handleSort = (key: string) => {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  const concluidas = services.filter(
    (service) => acceptanceSummary(service).aceito
  ).length;
  const pendentes = services.length - concluidas;

  return (
    <>
      <PageHeader>
        <PageHeader.Content
          title="Aceitação"
          pageActions={
            <Button
              className="page-header-action"
              kind="secondary"
              renderIcon={Download}
              disabled={sorted.length === 0}
              onClick={() => exportAcceptance(sorted, config.checklist)}
            >
              Exportar Excel
            </Button>
          }
        >
          <PageHeader.ContentText subtitle="Serviços com o checklist totalmente concluído (aceitação concluída) e os que ainda estão pendentes." />
        </PageHeader.Content>
      </PageHeader>

      <Grid className="app-grid">
        <Column sm={4} md={8} lg={16}>
          <div className="services-panel" aria-label="Aceitação">
            <div className="services-panel__header">
              <h2 className="services-panel__title">Aceitação</h2>
              <p className="services-panel__description">
                {`${concluidas} concluída(s) · ${pendentes} pendente(s)`}
              </p>
            </div>

            <div className="activities-toolbar">
              <Search
                id="busca-aceitacao"
                labelText="Buscar serviços"
                placeholder="Buscar por serviço, AFL, site, end, projeto ou ROM"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onClear={() => setSearch('')}
                closeButtonLabelText="Limpar busca"
              />

              <Select
                id="filtro-aceitacao"
                className="status-filter"
                labelText="Filtrar aceitação"
                hideLabel
                inline
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as AcceptanceFilter)
                }
              >
                <SelectItem value="todas" text="Todas" />
                <SelectItem value="concluidas" text="Concluídas" />
                <SelectItem value="pendentes" text="Pendentes" />
              </Select>
            </div>

            {loadError && (
              <div className="app-notice">
                <InlineNotification
                  kind="error"
                  lowContrast
                  title="Não foi possível carregar a aceitação"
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
                <Table aria-label="Aceitação">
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
                    {pagedRows.map((service) => {
                      const resumo = acceptanceSummary(service);

                      return (
                        <TableRow key={service.id}>
                          <TableCell>{service.aflCode || '—'}</TableCell>
                          <TableCell>
                            <Link
                              className="service-name"
                              href={`#/servicos/${encodeURIComponent(
                                service.id
                              )}`}
                            >
                              {service.nome}
                            </Link>
                          </TableCell>
                          <TableCell>{service.siteId || '—'}</TableCell>

                          <TableCell>
                            {`${resumo.concluidas}/${resumo.total}`}
                          </TableCell>
                          <TableCell>
                            {resumo.aceito ? (
                              <Tag type="green" size="sm">
                                Concluída
                              </Tag>
                            ) : (
                              <Tag type="gray" size="sm">
                                Pendente
                              </Tag>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}

                    {sorted.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={COLUMNS.length}>
                          <p className="activities-empty">
                            Nenhum serviço encontrado.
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
                    onChange={({ page: nextPage, pageSize: nextPageSize }) => {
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
