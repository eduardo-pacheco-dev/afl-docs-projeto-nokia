import type { ConfigListKey, Service } from '../types';
import { normalizeSearch } from '../utils';

export const SERVICE_SEARCH_FIELDS: (keyof Service)[] = [
  'nome',
  'descricao',
  'categoria',
  'projeto',
  'responsavel',
  'responsavelTecnico',
  'responsavelAnalista',
  'status',
  'criticidade',
  'aflCode',
  'oc',
  'osFamEntrega',
  'osFamInstalacao',
  'osFamPanoramica',
  'siteId',
  'endId',
  'idDetentora',
  'detentora',
];

export function sortServices(services: Service[]): Service[] {
  return [...services].sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR')
  );
}

export const ALL_STATUS_FILTER = 'todos';

export function filterServices(
  services: Service[],
  search: string,
  status: string,
  allStatus: string = ALL_STATUS_FILTER
): Service[] {
  const term = normalizeSearch(search);

  return services.filter((service) => {
    if (status !== allStatus && service.status !== status) {
      return false;
    }

    if (!term) {
      return true;
    }

    const haystack = normalizeSearch(
      SERVICE_SEARCH_FIELDS.map((field) => String(service[field] || '')).join(
        ' '
      )
    );

    return haystack.includes(term);
  });
}

export const CONFIG_SERVICE_FIELDS: Record<ConfigListKey, keyof Service> = {
  categorias: 'categoria',
  status: 'status',
  criticidades: 'criticidade',
  projetos: 'projeto',
  responsaveis: 'responsavel',
  responsaveisTecnicos: 'responsavelTecnico',
  responsaveisAnalistas: 'responsavelAnalista',
};

export function countConfigUsage(
  services: Service[],
  key: ConfigListKey,
  value: string
): number {
  const field = CONFIG_SERVICE_FIELDS[key];

  return services.filter((service) => service[field] === value).length;
}

/**
 * Mantém a configuração sincronizada com os serviços já carregados.
 */
export function withUpdatedService(
  services: Service[],
  updated: Service
): Service[] {
  return sortServices(
    services.map((service) =>
      service.id === updated.id ? updated : service
    )
  );
}
