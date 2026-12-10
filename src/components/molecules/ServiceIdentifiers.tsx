import type { Service } from '../../types';

export interface ServiceIdentifiersProps {
  service?: Service | null;
}

/**
 * Identificadores operacionais de um serviço (AFL, OC, OS FAM, site e
 * detentora).
 */
export default function ServiceIdentifiers({
  service,
}: ServiceIdentifiersProps) {
  return (
    <div className="service-identifiers">
      <span>
        <span className="service-identifiers__label">AFL:</span>{' '}
        {service?.aflCode || '—'}
        <span className="service-identifiers__separator"> · </span>
        <span className="service-identifiers__label">OC:</span>{' '}
        {service?.oc || '—'}
      </span>
      <span title="OS FAM Entrega / Instalação / Panorâmica">
        <span className="service-identifiers__label">OS FAM:</span> E{' '}
        {service?.osFamEntrega || '—'} · I{' '}
        {service?.osFamInstalacao || '—'} · P{' '}
        {service?.osFamPanoramica || '—'}
      </span>
      <span>
        <span className="service-identifiers__label">Site:</span>{' '}
        {service?.siteId || '—'}
        <span className="service-identifiers__separator"> · </span>
        <span className="service-identifiers__label">End:</span>{' '}
        {service?.endId || '—'}
      </span>
      <span>
        <span className="service-identifiers__label">Detentora:</span>{' '}
        {service?.detentora || '—'}
        <span className="service-identifiers__separator"> · </span>
        <span className="service-identifiers__label">ID:</span>{' '}
        {service?.idDetentora || '—'}
      </span>
    </div>
  );
}
