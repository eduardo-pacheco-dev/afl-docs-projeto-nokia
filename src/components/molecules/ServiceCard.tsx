import { IconButton, Link, Tile } from '@carbon/react';
import { Edit, TrashCan } from '@carbon/icons-react';
import type { Service } from '../../types';
import { formatDate } from '../../utils';
import CriticidadeTag from '../atoms/CriticidadeTag';
import StatusTag from '../atoms/StatusTag';
import ServiceIdentifiers from './ServiceIdentifiers';
import ServiceResponsibles from './ServiceResponsibles';

export interface ServiceCardProps {
  service: Service;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
}

/**
 * Cartão de serviço utilizado na visualização em grade.
 */
export default function ServiceCard({
  service,
  onEdit,
  onDelete,
}: ServiceCardProps) {
  return (
    <Tile className="service-card">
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
        <StatusTag status={service.status} />
        <CriticidadeTag criticidade={service.criticidade} />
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
  );
}
