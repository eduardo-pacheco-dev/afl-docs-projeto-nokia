import { EMPTY_SERVICE } from '../constants';
import type {
  AppConfig,
  Service,
  ServiceFormErrors,
  ServiceFormField,
  ServiceFormState,
  ServicePayload,
} from '../types';
import { parseCoordinateInput } from '../utils';

export interface FormStep {
  label: string;
  fields: ServiceFormField[];
}

export const SERVICE_FORM_STEPS: FormStep[] = [
  {
    label: 'Informações gerais',
    fields: ['nome', 'categoria', 'responsavel', 'status', 'criticidade'],
  },
  {
    label: 'Responsáveis e site',
    fields: ['latitude', 'longitude'],
  },
  { label: 'Identificadores', fields: [] },
];

/**
 * Converte um serviço persistido no estado editável do formulário.
 */
export function serviceToFormState(service: Service): ServiceFormState {
  return {
    nome: service.nome || '',
    descricao: service.descricao || '',
    categoria: service.categoria || '',
    responsavel: service.responsavel || '',
    status: service.status || '',
    criticidade: service.criticidade || '',
    aflCode: service.aflCode || '',
    oc: service.oc || '',
    rom: service.rom || '',
    osFamEntrega: service.osFamEntrega || '',
    osFamInstalacao: service.osFamInstalacao || '',
    osFamPanoramica: service.osFamPanoramica || '',
    responsavelTecnico: service.responsavelTecnico || '',
    responsavelAnalista: service.responsavelAnalista || '',
    siteId: service.siteId || '',
    endId: service.endId || '',
    idDetentora: service.idDetentora || '',
    detentora: service.detentora || '',
    projeto: service.projeto || '',
    timeAvaliacao: service.timeAvaliacao || '',
    dataInicioPlanejada: service.dataInicioPlanejada || '',
    latitude: service.latitude || '',
    longitude: service.longitude || '',
  };
}

/**
 * Converte um serviço (ou o formulário vazio) no estado editável do formulário.
 */
export function toFormState(
  service: Service | null,
  config: AppConfig
): ServiceFormState {
  if (!service) {
    return {
      ...EMPTY_SERVICE,
      status: config.status[0] || 'Ativo',
      criticidade: config.criticidades[0] || 'Média',
    };
  }

  const form = serviceToFormState(service);

  return {
    ...form,
    status: form.status || config.status[0] || 'Ativo',
    criticidade: form.criticidade || config.criticidades[0] || 'Média',
  };
}

/**
 * Garante que a opção atual continue disponível mesmo quando removida da
 * configuração.
 */
export function optionsWithCurrent(
  options: string[],
  current: string
): string[] {
  if (!current || options.includes(current)) {
    return options;
  }

  return [...options, current];
}

/**
 * Normaliza coordenadas e aplica trim nos campos de texto antes de enviar.
 */
export function toServicePayload(form: ServiceFormState): ServicePayload {
  const latitude = parseCoordinateInput(form.latitude, 'lat');
  const longitude = parseCoordinateInput(form.longitude, 'lng');

  return {
    nome: form.nome.trim(),
    descricao: form.descricao.trim(),
    categoria: form.categoria,
    responsavel: form.responsavel.trim(),
    status: form.status,
    criticidade: form.criticidade,
    aflCode: form.aflCode.trim(),
    oc: form.oc.trim(),
    rom: form.rom.trim(),
    osFamEntrega: form.osFamEntrega.trim(),
    osFamInstalacao: form.osFamInstalacao.trim(),
    osFamPanoramica: form.osFamPanoramica.trim(),
    responsavelTecnico: form.responsavelTecnico.trim(),
    responsavelAnalista: form.responsavelAnalista.trim(),
    siteId: form.siteId.trim(),
    endId: form.endId.trim(),
    idDetentora: form.idDetentora.trim(),
    detentora: form.detentora.trim(),
    projeto: form.projeto.trim(),
    timeAvaliacao: form.timeAvaliacao,
    dataInicioPlanejada: form.dataInicioPlanejada,
    latitude:
      latitude === null || !Number.isFinite(latitude)
        ? form.latitude.trim()
        : String(latitude),
    longitude:
      longitude === null || !Number.isFinite(longitude)
        ? form.longitude.trim()
        : String(longitude),
  };
}

/**
 * Valida os campos obrigatórios e as coordenadas do formulário.
 */
export function validateServiceForm(
  form: ServiceFormState
): ServiceFormErrors {
  const errors: ServiceFormErrors = {};

  if (!form.nome.trim()) {
    errors.nome = 'Informe o nome do serviço.';
  }
  if (!form.categoria) {
    errors.categoria = 'Selecione uma categoria.';
  }
  if (!form.responsavel.trim()) {
    errors.responsavel = 'Informe o responsável pelo serviço.';
  }
  if (!form.status) {
    errors.status = 'Selecione um status.';
  }
  if (!form.criticidade) {
    errors.criticidade = 'Selecione uma criticidade.';
  }

  const latitude = parseCoordinateInput(form.latitude, 'lat');
  const longitude = parseCoordinateInput(form.longitude, 'lng');

  if (latitude === null && longitude !== null) {
    errors.latitude = 'Informe a latitude.';
  } else if (latitude !== null && longitude === null) {
    errors.longitude = 'Informe a longitude.';
  }

  if (
    latitude !== null &&
    (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)
  ) {
    errors.latitude =
      'Informe uma latitude válida em decimal ou graus, entre -90 e 90.';
  }

  if (
    longitude !== null &&
    (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
  ) {
    errors.longitude =
      'Informe uma longitude válida em decimal ou graus, entre -180 e 180.';
  }

  return errors;
}

/**
 * Valida somente os campos informados do formulário.
 */
export function validateServiceFields(
  fields: ServiceFormField[],
  form: ServiceFormState
): ServiceFormErrors {
  const allErrors = validateServiceForm(form);
  const errors: ServiceFormErrors = {};

  (Object.keys(allErrors) as ServiceFormField[]).forEach((field) => {
    if (fields.includes(field)) {
      errors[field] = allErrors[field];
    }
  });

  return errors;
}

/**
 * Valida somente os campos pertencentes a uma etapa do formulário.
 */
export function validateServiceStep(
  stepIndex: number,
  form: ServiceFormState
): ServiceFormErrors {
  return validateServiceFields(
    SERVICE_FORM_STEPS[stepIndex]?.fields || [],
    form
  );
}
