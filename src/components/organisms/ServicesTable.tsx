import { useEffect, useMemo, useState } from 'react';
import {
  DataTable,
  DataTableSkeleton,
  IconButton,
  Link,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Button,
} from '@carbon/react';
import { Edit, TrashCan } from '@carbon/icons-react';
import type { Service } from '../../types';
import {
  ALL_STATUS_FILTER,
  filterServices,
} from '../../domain/catalog';
import { formatDate, readStorage, writeStorage } from '../../utils';
import CatalogEmptyState from '../atoms/CatalogEmptyState';
import StatusTag from '../atoms/StatusTag';
import CriticidadeTag from '../atoms/CriticidadeTag';
import ServiceClassification from '../molecules/ServiceClassification';
import ServiceIdentifiers from '../molecules/ServiceIdentifiers';
import ServiceResponsibles from '../molecules/ServiceResponsibles';
import ServiceCard from '../molecules/ServiceCard';
import ServiceFilters, { type CatalogView } from '../molecules/ServiceFilters';

const VIEW_STORAGE_KEY = 'gestao-servicos:view';
const PAGE_SIZES = [5, 10, 20, 50];

const HEADERS = [
  { key: 'nome', header: 'Serviço' },
  { key: 'categoria', header: 'Categoria / Projeto' },
  { key: 'responsaveis', header: 'Responsáveis' },
  { key: 'status', header: 'Status' },
  { key: 'criticidade', header: 'Criticidade' },
  { key: 'identificadores', header: 'Identificadores' },
  { key: 'atualizadoEm', header: 'Atualizado em' },
  { key: 'acoes', header: 'Ações' },
];

interface ServiceRow {
  id: string;
  nome: string;
  categoria: string;
  responsaveis: string;
  status: string;
  criticidade: string;
  identificadores: string;
  atualizadoEm: string;
  acoes: string;
}

export interface ServicesTableProps {
  services: Service[];
  loading: boolean;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
  onCreate: () => void;
  statusOptions?: string[];
}

/**
 * Tabela e visão em cartões, com busca, filtro, ordenação e paginação.
 */
export default function ServicesTable({
  services,
  loading,
  onEdit,
  onDelete,
  onCreate,
  statusOptions = [],
}: ServicesTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(ALL_STATUS_FILTER);
  const [view, setView] = useState<CatalogView>(() =>
    readStorage(VIEW_STORAGE_KEY) === 'cards' ? 'cards' : 'table'
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    writeStorage(VIEW_STORAGE_KEY, view);
  }, [view]);

  const filtered = useMemo(
    () => filterServices(services, search, statusFilter),
    [services, search, statusFilter]
  );

  const serviceById = useMemo(
    () => new Map(services.map((service) => [service.id, service])),
    [services]
  );

  const rows = useMemo<ServiceRow[]>(
    () =>
      filtered.map((service) => ({
        id: service.id,
        nome: service.nome,
        categoria: service.categoria,
        responsaveis: '',
        status: service.status,
        criticidade: service.criticidade,
        identificadores: '',
        atualizadoEm: formatDate(service.atualizadoEm),
        acoes: '',
      })),
    [filtered]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageStart = (page - 1) * pageSize;
  const paginatedServices = filtered.slice(pageStart, pageStart + pageSize);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter(ALL_STATUS_FILTER);
    setPage(1);
  };

  if (loading && services.length === 0) {
    return (
      <DataTableSkeleton
        columnCount={HEADERS.length}
        rowCount={5}
        showHeader
        showToolbar
      />
    );
  }

  const hasFilters =
    search.trim().length > 0 || statusFilter !== ALL_STATUS_FILTER;
  const isEmpty = services.length === 0;
  const description = isEmpty
    ? '0 serviços'
    : `${filtered.length} de ${services.length} ${
        services.length === 1 ? 'serviço' : 'serviços'
      }`;

  const emptyState = (
    <CatalogEmptyState
      isEmpty={isEmpty}
      onCreate={onCreate}
      onClearFilters={clearFilters}
    />
  );

  return (
    <section className="services-panel" aria-label="Catálogo de serviços">
      <div className="services-panel__header">
        <h2 className="services-panel__title">Todos os serviços</h2>
        <p className="services-panel__description">{description}</p>
      </div>

      <ServiceFilters
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statusOptions={statusOptions}
        allStatus={ALL_STATUS_FILTER}
        view={view}
        onViewChange={setView}
      />

      {view === 'table' ? (
        <DataTable rows={rows} headers={HEADERS}>
          {({
            rows: tableRows,
            headers,
            getHeaderProps,
            getRowProps,
            getTableProps,
          }) => {
            const visibleRows = tableRows.slice(
              pageStart,
              pageStart + pageSize
            );

            return (
              <Table
                {...getTableProps()}
                aria-label="Serviços cadastrados"
              >
                <TableHead>
                  <TableRow>
                    {headers.map((header) => {
                      const { key, ...headerProps } = getHeaderProps({
                        header,
                        isSortable:
                          header.key !== 'acoes' &&
                          header.key !== 'identificadores' &&
                          header.key !== 'responsaveis',
                      });

                      return (
                        <TableHeader key={key} {...headerProps}>
                          {header.header}
                        </TableHeader>
                      );
                    })}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visibleRows.map((row) => {
                    const service = serviceById.get(row.id);
                    const { key, ...rowProps } = getRowProps({ row });

                    return (
                      <TableRow key={key} {...rowProps}>
                        {row.cells.map((cell) => {
                          if (cell.info.header === 'nome') {
                            return (
                              <TableCell key={cell.id}>
                                <Link
                                  className="service-name"
                                  href={`#/servicos/${encodeURIComponent(
                                    service?.id || ''
                                  )}`}
                                >
                                  {cell.value}
                                </Link>
                              </TableCell>
                            );
                          }

                          if (cell.info.header === 'categoria') {
                            return (
                              <TableCell key={cell.id}>
                                <ServiceClassification service={service} />
                              </TableCell>
                            );
                          }

                          if (cell.info.header === 'responsaveis') {
                            return (
                              <TableCell key={cell.id}>
                                <ServiceResponsibles service={service} />
                              </TableCell>
                            );
                          }

                          if (cell.info.header === 'status') {
                            return (
                              <TableCell key={cell.id}>
                                <StatusTag status={String(cell.value)} />
                              </TableCell>
                            );
                          }

                          if (cell.info.header === 'criticidade') {
                            return (
                              <TableCell key={cell.id}>
                                <CriticidadeTag
                                  criticidade={String(cell.value)}
                                />
                              </TableCell>
                            );
                          }

                          if (cell.info.header === 'identificadores') {
                            return (
                              <TableCell key={cell.id}>
                                <ServiceIdentifiers service={service} />
                              </TableCell>
                            );
                          }

                          if (cell.info.header === 'acoes') {
                            return (
                              <TableCell
                                key={cell.id}
                                className="table-actions-cell"
                              >
                                <div className="table-actions">
                                  <IconButton
                                    label={`Editar ${
                                      service?.nome || 'serviço'
                                    }`}
                                    kind="ghost"
                                    size="sm"
                                    autoAlign
                                    onClick={() =>
                                      service && onEdit(service)
                                    }
                                  >
                                    <Edit />
                                  </IconButton>
                                  <IconButton
                                    label={`Excluir ${
                                      service?.nome || 'serviço'
                                    }`}
                                    kind="ghost"
                                    size="sm"
                                    autoAlign
                                    onClick={() =>
                                      service && onDelete(service)
                                    }
                                  >
                                    <TrashCan />
                                  </IconButton>
                                </div>
                              </TableCell>
                            );
                          }

                          return (
                            <TableCell key={cell.id}>
                              {cell.value || '—'}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })}

                  {filtered.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={headers.length}
                        className="table-empty-cell"
                      >
                        {emptyState}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            );
          }}
        </DataTable>
      ) : (
        <div className="service-card-grid">
          {paginatedServices.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}

          {filtered.length === 0 && (
            <div className="service-card-grid__empty">{emptyState}</div>
          )}
        </div>
      )}

      {filtered.length > 0 && (
        <Pagination
          className="services-pagination"
          page={page}
          pageSize={pageSize}
          pageSizes={PAGE_SIZES}
          totalItems={filtered.length}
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
            `Página de ${total} ${total === 1 ? 'página' : 'páginas'}`
          }
        />
      )}

      {hasFilters && filtered.length > 0 && (
        <div className="table-footer">
          <Button kind="ghost" size="sm" onClick={clearFilters}>
            Limpar filtros
          </Button>
        </div>
      )}
    </section>
  );
}
