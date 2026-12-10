import type { ReactNode } from 'react';

export interface MetaItemProps {
  label: string;
  value: ReactNode;
  title?: string;
}

/**
 * Item de metadados exibido no cabeçalho das páginas de detalhes.
 */
export default function MetaItem({ label, value, title }: MetaItemProps) {
  return (
    <div className="details-header__meta-item">
      <span className="details-header__meta-label">{label}</span>
      <span className="details-header__meta-value" title={title}>
        {value || '—'}
      </span>
    </div>
  );
}
