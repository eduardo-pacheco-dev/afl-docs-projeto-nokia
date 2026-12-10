import type { ComponentType, ReactNode } from 'react';
import { Tile } from '@carbon/react';

export interface DetailsCardProps {
  title: string;
  icon?: ComponentType<{ size?: number; className?: string }>;
  children: ReactNode;
  className?: string;
}

/**
 * Cartão padrão das páginas de detalhes, com título e ícone opcional.
 */
export default function DetailsCard({
  title,
  icon: Icon,
  children,
  className = '',
}: DetailsCardProps) {
  return (
    <Tile className={`details-card${className ? ` ${className}` : ''}`}>
      <div className="details-card__header">
        {Icon && <Icon size={20} className="details-card__icon" />}
        <h2 className="details-card__title">{title}</h2>
      </div>
      {children}
    </Tile>
  );
}
