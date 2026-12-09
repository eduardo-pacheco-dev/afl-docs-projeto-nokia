import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  ContentSwitcher,
  DataTable,
  DataTableSkeleton,
  IconButton,
  IconSwitch,
  Link,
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
  Tile,
} from '@carbon/react';
import {
  Add,
  Edit,
  Grid as GridIcon,
  Table as TableIcon,
  TrashCan,
} from '@carbon/icons-react';
import {
  CRITICIDADE_TAG_TYPE,
  STATUS_TAG_TYPE,
} from '../constants.js';
import { formatDate, normalizeSearch } from '../utils.js';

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

const ALL_STATUS = 'todos';
const PAGE_SIZES = [5, 10, 20, 50];

function ServiceIdentifiers({ service }) {
  const data = service || {};

  return (
    <div className="service-identifiers">
      <span>
        <span className="service-identifiers__label">AFL:</span>{' '}
        {data.aflCode || '—'}
        <span className="service-identifiers__separator"> · </span>
        <span className="service-identifiers__label">OC:</span>{' '}
        {data.oc || '—'}
      </span>
      <span title="OS FAM Entrega / Instalação / Panorâmica">
        <span className="service-identifiers__label">OS FAM:</span> E{' '}
        {data.osFamEntrega || '—'} · I {data.osFamInstalacao || '—'} · P{' '}
        {data.osFamPanoramica || '—'}
      </span>
      <span>
        <span className="service-identifiers__label">Site:</span>{' '}
        {data.siteId || '—'}
        <span className="service-identifiers__separator"> · </span>
        <span className="service-identifiers__label">End:</span>{' '}
        {data.endId || '—'}
      </span>
      <span>
        <span className="service-identifiers__label">Detentora:</span>{' '}
        {data.detentora || '—'}
        <span className="service-identifiers__separator"> · </span>
        <span className="service-identifiers__label">ID:</span>{' '}
        {data.idDetentora || '—'}
      </span>
    </div>
  );
}

function ServiceResponsibles({ service }) {
  const data = service || {};

  return (
    <div className="service-responsibles">
      <span>{data.responsavel || '—'}</span>
      <span className="service-responsibles__secondary">
        Técnico: {data.responsavelTecnico || '—'} · Analista:{' '}
        {data.responsavelAnalista || '—'}
      </span>
    </div>
  );
}

function ServiceClassification({ service }) {
  const data = service || {};

  return (
    <div className="service-classification">
      <span>{data.categoria || '—'}</span>
      <span className="service-classification__project">
        Projeto: {data.projeto || '—'}
      </span>
    </div>
  );
}

function ServicesEmpty({ isEmpty, onCreate, onClearFilters }) {
  return (
    <div className="table-empty">
      <p className="table-empty__title">
        {isEmpty ? 'Nenhum serviço cadastrado' : 'Nenhum serviço encontrado'}
      </p>
      <p className="table-empty__description">
        {isEmpty
          ? 'Cadastre o primeiro serviço para começar a organizar o catálogo.'
          : 'Revise a busca e o filtro de status para encontrar o serviço desejado.'}
      </p>
      <Button
        kind={isEmpty ? 'primary' : 'tertiary'}
        renderIcon={isEmpty ? Add : undefined}
        onClick={isEmpty ? onCreate : onClearFilters}
      >
        {isEmpty ? 'Novo serviço' : 'Limpar filtros'}
      </Button>
    </div>
  );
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
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(ALL_STATUS);
  const [view, setView] = useState(() => {
    try {
      return window.localStorage.getItem('gestao-servicos:view') === 'cards'
        ? 'cards'
        : 'table';
    } catch (error) {
      return 'table';
    }
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    try {
      window.localStorage.setItem('gestao-servicos:view', view);
    } catch (error) {
      // Mantém apenas na sessão.
    }
  }, [view]);

  const filtered = useMemo(() => {
    const term = normalizeSearch(search);

    return services.filter((service) => {
      const matchesStatus =
        statusFilter === ALL_STATUS || service.status === statusFilter;

      if (!matchesStatus) {
        return false;
      }

      if (!term) {
        return true;
      }

      const haystack = normalizeSearch(
        [
          service.nome,
          service.descricao,
          service.categoria,
          service.projeto,
          service.responsavel,
          service.responsavelTecnico,
          service.responsavelAnalista,
          service.status,
          service.criticidade,
          service.aflCode,
          service.oc,
          service.osFamEntrega,
          service.osFamInstalacao,
          service.osFamPanoramica,
          service.siteId,
          service.endId,
          service.idDetentora,
          service.detentora,
        ].join(' ')
      );

      return haystack.includes(term);
    });
  }, [services, search, statusFilter]);

  const serviceById = useMemo(
    () => new Map(services.map((service) => [service.id, service])),
    [services]
  );

  const rows = useMemo(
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
    setStatusFilter(ALL_STATUS);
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

  const hasFilters = search.trim().length > 0 || statusFilter !== ALL_STATUS;
  const isEmpty = services.length === 0;
  const description = isEmpty
    ? '0 serviços'
    : `${filtered.length} de ${services.length} ${
        services.length === 1 ? 'serviço' : 'serviços'
      }`;

  const emptyState = (
    <ServicesEmpty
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

      <div className="services-toolbar">
        <Search
          id="busca-servicos"
          labelText="Buscar serviços"
          placeholder="Buscar por nome, responsável ou categoria"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onClear={() => setSearch('')}
          closeButtonLabelText="Limpar busca"
        />

        <Select
          id="filtro-status"
          className="status-filter"
          labelText="Filtrar por status"
          hideLabel
          inline
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <SelectItem value={ALL_STATUS} text="Todos os status" />
          {statusOptions.map((status) => (
            <SelectItem key={status} value={status} text={status} />
          ))}
        </Select>

        <ContentSwitcher
          className="view-switcher"
          selectedIndex={view === 'table' ? 0 : 1}
          onChange={({ index }) => setView(index === 0 ? 'table' : 'cards')}
          size="md"
        >
          <IconSwitch name="table" text="Visualização em tabela">
            <TableIcon />
          </IconSwitch>
          <IconSwitch name="cards" text="Visualização em cartões">
            <GridIcon />
          </IconSwitch>
        </ContentSwitcher>
      </div>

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
                                <Tag
                                  type={
                                    STATUS_TAG_TYPE[cell.value] || 'gray'
                                  }
                                  size="md"
                                >
                                  {cell.value}
                                </Tag>
                              </TableCell>
                            );
                          }

                          if (cell.info.header === 'criticidade') {
                            return (
                              <TableCell key={cell.id}>
                                <Tag
                                  type={
                                    CRITICIDADE_TAG_TYPE[cell.value] ||
                                    'outline'
                                  }
                                  size="md"
                                >
                                  {cell.value}
                                </Tag>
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
            <Tile key={service.id} className="service-card">
              <div className="service-card__header">
                <h3 className="service-card__title">
                  <Link href={`#/servicos/${encodeURIComponent(service.id)}`}>
                    {service.nome}
                  </Link>
                </h3>
                <div className="service-card__actions">
                  <IconButton
                    label={`Editar ${service.nome}`}
                    kind="ghost"
                    size="sm"
                    onClick={() => onEdit(service)}
                  >
                    <Edit />
                  </IconButton>
                  <IconButton
                    label={`Excluir ${service.nome}`}
                    kind="ghost"
                    size="sm"
                    onClick={() => onDelete(service)}
                  >
                    <TrashCan />
                  </IconButton>
                </div>
              </div>

              <div className="service-card__tags">
                <Tag
                  type={STATUS_TAG_TYPE[service.status] || 'gray'}
                  size="md"
                >
                  {service.status}
                </Tag>
                <Tag
                  type={
                    CRITICIDADE_TAG_TYPE[service.criticidade] || 'outline'
                  }
                  size="md"
                >
                  {service.criticidade}
                </Tag>
              </div>

              <p className="service-card__description">
                {service.descricao || 'Sem descrição.'}
              </p>

              <div className="service-card__meta">
                <div>
                  <span className="service-card__label">Categoria</span>
                  <span>{service.categoria || '—'}</span>
                </div>
                <div>
                  <span className="service-card__label">Projeto</span>
                  <span>{service.projeto || '—'}</span>
                </div>
                <div>
                  <span className="service-card__label">Atualizado em</span>
                  <span>{formatDate(service.atualizadoEm)}</span>
                </div>
              </div>

              <ServiceResponsibles service={service} />
              <ServiceIdentifiers service={service} />
            </Tile>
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
          pageRangeText={(current, total) =>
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
