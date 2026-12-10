import {
  ContentSwitcher,
  IconSwitch,
  Search,
  Select,
  SelectItem,
} from '@carbon/react';
import {
  Grid as GridIcon,
  Table as TableIcon,
  TaskView as KanbanIcon,
} from '@carbon/icons-react';

export type CatalogView = 'table' | 'cards' | 'kanban';

const VIEW_INDEX: Record<CatalogView, number> = {
  table: 0,
  cards: 1,
  kanban: 2,
};

const INDEX_VIEW: CatalogView[] = ['table', 'cards', 'kanban'];

export interface ServiceFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  statusOptions: string[];
  allStatus: string;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
}

/**
 * Barra de busca, filtro de status e alternância de visualização.
 */
export default function ServiceFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  statusOptions,
  allStatus,
  view,
  onViewChange,
}: ServiceFiltersProps) {
  return (
    <div className="services-toolbar">
      <Search
        id="busca-servicos"
        labelText="Buscar serviços"
        placeholder="Buscar por nome, responsável ou categoria"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        onClear={() => onSearchChange('')}
        closeButtonLabelText="Limpar busca"
      />

      <Select
        id="filtro-status"
        className="status-filter"
        labelText="Filtrar por status"
        hideLabel
        inline
        value={statusFilter}
        onChange={(event) => onStatusFilterChange(event.target.value)}
      >
        <SelectItem value={allStatus} text="Todos os status" />
        {statusOptions.map((status) => (
          <SelectItem key={status} value={status} text={status} />
        ))}
      </Select>

      <ContentSwitcher
        className="view-switcher"
        selectedIndex={VIEW_INDEX[view]}
        onChange={({ index }) =>
          onViewChange(INDEX_VIEW[index ?? 0] || 'table')
        }
        size="md"
      >
        <IconSwitch name="table" text="Visualização em tabela">
          <TableIcon />
        </IconSwitch>
        <IconSwitch name="cards" text="Visualização em cartões">
          <GridIcon />
        </IconSwitch>
        <IconSwitch name="kanban" text="Visualização em Kanban">
          <KanbanIcon />
        </IconSwitch>
      </ContentSwitcher>
    </div>
  );
}
