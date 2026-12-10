import type { Service } from '../../types';

export interface ServiceResponsiblesProps {
  service?: Service | null;
}

/**
 * Responsável principal e responsáveis técnico/analista.
 */
export default function ServiceResponsibles({
  service,
}: ServiceResponsiblesProps) {
  return (
    <div className="service-responsibles">
      <span>{service?.responsavel || '—'}</span>
      <span className="service-responsibles__secondary">
        Técnico: {service?.responsavelTecnico || '—'} · Analista:{' '}
        {service?.responsavelAnalista || '—'}
      </span>
    </div>
  );
}
