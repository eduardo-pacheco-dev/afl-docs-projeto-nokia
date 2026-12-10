import type { ConfigListKey, Service } from '../types';

export interface ConfigSection {
  key: ConfigListKey;
  title: string;
  description: string;
  field: keyof Service;
  addLabel: string;
  placeholder: string;
  sortable: boolean;
  blockRemoval: boolean;
  requiredOption: boolean;
}

export const CONFIG_SECTIONS: ConfigSection[] = [
  {
    key: 'categorias',
    title: 'Categorias',
    description: 'Opções usadas para classificar os serviços.',
    field: 'categoria',
    addLabel: 'Nova categoria',
    placeholder: 'Ex.: Observabilidade',
    sortable: true,
    blockRemoval: true,
    requiredOption: true,
  },
  {
    key: 'status',
    title: 'Status',
    description: 'Estados disponíveis para o ciclo de vida do serviço.',
    field: 'status',
    addLabel: 'Novo status',
    placeholder: 'Ex.: Suspenso',
    sortable: true,
    blockRemoval: true,
    requiredOption: true,
  },
  {
    key: 'criticidades',
    title: 'Criticidades',
    description: 'Níveis de criticidade exibidos no catálogo.',
    field: 'criticidade',
    addLabel: 'Nova criticidade',
    placeholder: 'Ex.: Muito alta',
    sortable: true,
    blockRemoval: true,
    requiredOption: true,
  },
  {
    key: 'projetos',
    title: 'Projetos',
    description: 'Projetos disponíveis para associação aos serviços.',
    field: 'projeto',
    addLabel: 'Novo projeto',
    placeholder: 'Ex.: Projeto Nokia 2026',
    sortable: true,
    blockRemoval: true,
    requiredOption: false,
  },
  {
    key: 'responsaveis',
    title: 'Responsáveis',
    description: 'Sugestões para o responsável geral do serviço.',
    field: 'responsavel',
    addLabel: 'Novo responsável',
    placeholder: 'Ex.: Time de Plataforma',
    sortable: true,
    blockRemoval: false,
    requiredOption: false,
  },
  {
    key: 'responsaveisTecnicos',
    title: 'Responsáveis técnicos',
    description: 'Sugestões para o responsável técnico.',
    field: 'responsavelTecnico',
    addLabel: 'Novo responsável técnico',
    placeholder: 'Ex.: Carlos Mendes',
    sortable: true,
    blockRemoval: false,
    requiredOption: false,
  },
  {
    key: 'responsaveisAnalistas',
    title: 'Responsáveis analistas',
    description: 'Sugestões para o responsável analista.',
    field: 'responsavelAnalista',
    addLabel: 'Novo responsável analista',
    placeholder: 'Ex.: Ana Souza',
    sortable: true,
    blockRemoval: false,
    requiredOption: false,
  },
];
