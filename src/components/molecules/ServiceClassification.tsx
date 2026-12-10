import type { Service } from '../../types';

export interface ServiceClassificationProps {
  service?: Service | null;
}

/**
 * Categoria e projeto do serviço.
 */
export default function ServiceClassification({
  service,
}: ServiceClassificationProps) {
  return (
    <div className="service-classification">
      <span>{service?.categoria || '—'}</span>
      <span className="service-classification__project">
        Projeto: {service?.projeto || '—'}
      </span>
    </div>
  );
}
