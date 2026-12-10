import { Button } from '@carbon/react';
import { Add } from '@carbon/icons-react';

export interface CatalogEmptyStateProps {
  isEmpty: boolean;
  onCreate: () => void;
  onClearFilters: () => void;
}

/**
 * Estado vazio da listagem de serviços (catálogo vazio ou filtros sem
 * resultado).
 */
export default function CatalogEmptyState({
  isEmpty,
  onCreate,
  onClearFilters,
}: CatalogEmptyStateProps) {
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
