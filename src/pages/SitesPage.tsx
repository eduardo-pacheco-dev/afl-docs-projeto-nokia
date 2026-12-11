import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Column,
  DataTableSkeleton,
  Grid,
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
import type { Service } from '../types';
import { normalizeSearch } from '../utils';
import { exportSites } from '../utils/excel';

export interface SitesPageProps {
  services: Service[];
  loading: boolean;
}

type OsFilter = 'todos' | 'com' | 'sem';
type SortKey =
  | 'site'
  | 'servico'
  | 'entrega'
  | 'instalacao'
  | 'panoramica'
  | 'situacao';
type SortDirection = 'asc' | 'desc';

const PAGE_SIZES = [5, 10, 20, 50];

const COLUMNS: { key: SortKey; header: string }[] = [
  { key: 'site', header: 'Site Id' },
  { key: 'servico', header: 'Serviço' },
  { key: 'entrega', header: 'OS FAM Entrega' },
  { key: 'instalacao', header: 'OS FAM Instalação' },
  { key: 'panoramica', header: 'OS FAM Panorâmica' },
  { key: 'situacao', header: 'Situação' },
];

function temOs(service: Service): boolean {
  return Boolean(
    service.osFamEntrega ||
      service.osFamInstalacao ||
      service.osFamPanoramica
  );
}

function sortValue(service: Service, key: SortKey): string | number {
  switch (key) {
    case 'site':
      return (service.siteId || '\uffff').toLocaleLowerCase('pt-BR');
    case 'servico':
      return service.nome.toLocaleLowerCase('pt-BR');
    case 'entrega':
      return (service.osFamEntrega || '\uffff').toLocaleLowerCase('pt-BR');
    case 'instalacao':
      return (service.osFamInstalacao || '\uffff').toLocaleLowerCase('pt-BR');
    case 'panoramica':
      return (service.osFamPanoramica || '\uffff').toLocaleLowerCase('pt-BR');
    case 'situacao':
      return temOs(service) ? 0 : 1;
  }
}

/**
 * Página que relaciona os sites com as OS FAM cadastradas em cada serviço.
 */
export default function SitesPage({ services, loading }: SitesPageProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OsFilter>('todos');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDirection }>({
    key: 'servico',
    dir: 'asc',
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    const termo = normalizeSearch(search);

    return services.filter((service) => {
      const comOs = temOs(service);

      if (filter === 'com' && !comOs) {
        return false;
      }
      if (filter === 'sem' && comOs) {
        return false;
      }
      if (!termo) {
        return true;
      }

      return normalizeSearch(
        `${service.nome} ${service.siteId} ${service.osFamEntrega} ${service.osFamInstalacao} ${service.osFamPanoramica}`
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

  const handleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  const comOs = services.filter(temOs).length;
  const semOs = services.length - comOs;

  return (
    <>
      <PageHeader>
        <PageHeader.Content
          title="Sites e OS"
          pageActions={
            <Button
              className="page-header-action"
              kind="secondary"
              renderIcon={Download}
              disabled={sorted.length === 0}
              onClick={() => exportSites(sorted)}
            >
              Exportar Excel
            </Button>
          }
        >
          <PageHeader.ContentText subtitle="Verifique quais sites possuem OS FAM cadastrada e quais ainda estão sem OS." />
        </PageHeader.Content>
      </PageHeader>

      <Grid className="app-grid">
        <Column sm={4} md={8} lg={16}>
          <div className="services-panel" aria-label="Sites e OS">
            <div className="services-panel__header">
              <h2 className="services-panel__title">Sites</h2>
              <p className="services-panel__description">
                {`${comOs} com OS · ${semOs} sem OS`}
              </p>
            </div>

            <div className="activities-toolbar">
              <Search
                id="busca-sites"
                labelText="Buscar sites"
                placeholder="Buscar por serviço, site ou OS"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onClear={() => setSearch('')}
                closeButtonLabelText="Limpar busca"
              />

              <Select
                id="filtro-os"
                className="status-filter"
                labelText="Filtrar por OS"
                hideLabel
                inline
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as OsFilter)
                }
              >
                <SelectItem value="todos" text="Todos" />
                <SelectItem value="com" text="Com OS" />
                <SelectItem value="sem" text="Sem OS" />
              </Select>
            </div>

            {loading && services.length === 0 ? (
              <DataTableSkeleton
                columnCount={COLUMNS.length}
                rowCount={8}
                showHeader
                showToolbar={false}
              />
            ) : (
              <>
                <Table aria-label="Sites e OS">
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
                    {pagedRows.map((service) => (
                      <TableRow key={service.id}>
                        <TableCell>{service.siteId || '—'}</TableCell>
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
                        <TableCell>{service.osFamEntrega || '—'}</TableCell>
                        <TableCell>{service.osFamInstalacao || '—'}</TableCell>
                        <TableCell>{service.osFamPanoramica || '—'}</TableCell>
                        <TableCell>
                          {temOs(service) ? (
                            <Tag type="green" size="sm">
                              Com OS
                            </Tag>
                          ) : (
                            <Tag type="red" size="sm">
                              Sem OS
                            </Tag>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}

                    {sorted.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={COLUMNS.length}>
                          <p className="activities-empty">
                            Nenhum site encontrado.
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
