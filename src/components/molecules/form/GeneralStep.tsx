import {
  ComboBox,
  Select,
  SelectItem,
  TextArea,
  TextInput,
} from '@carbon/react';
import { TIMES_AVALIACAO } from '../../../constants';
import type {
  AppConfig,
  ServiceFormErrors,
  ServiceFormField,
  ServiceFormState,
} from '../../../types';
import { optionsWithCurrent } from '../../../domain/service';

export type FieldChangeHandler = (
  field: ServiceFormField
) => (event: { target: { value: string } }) => void;

export type FieldValueHandler = (
  field: ServiceFormField,
  value: string
) => void;

export interface ServiceFormStepProps {
  form: ServiceFormState;
  errors: ServiceFormErrors;
  updateField: FieldChangeHandler;
  setFieldValue: FieldValueHandler;
  saving: boolean;
  config: AppConfig;
}

/**
 * Primeira etapa do formulário: informações gerais do serviço.
 */
export default function GeneralStep({
  form,
  errors,
  updateField,
  setFieldValue,
  saving,
  config,
}: ServiceFormStepProps) {
  const categorias = optionsWithCurrent(config.categorias, form.categoria);
  const statuses = optionsWithCurrent(config.status, form.status);
  const criticidades = optionsWithCurrent(
    config.criticidades,
    form.criticidade
  );
  const responsaveis = optionsWithCurrent(
    config.responsaveis || [],
    form.responsavel
  );
  const projetos = optionsWithCurrent(config.projetos || [], form.projeto);

  return (
    <>
      <TextInput
        id="servico-nome"
        labelText="Nome do serviço"
        placeholder="Ex.: Portal de documentação"
        value={form.nome}
        onChange={updateField('nome')}
        invalid={Boolean(errors.nome)}
        invalidText={errors.nome}
        maxLength={120}
        required
        disabled={saving}
      />

      <TextArea
        id="servico-descricao"
        labelText="Descrição (opcional)"
        placeholder="Descreva o objetivo e o escopo do serviço."
        value={form.descricao}
        onChange={updateField('descricao')}
        maxCount={500}
        enableCounter
        rows={3}
        disabled={saving}
      />

      <div className="form-grid">
        <Select
          id="servico-categoria"
          labelText="Categoria"
          value={form.categoria}
          onChange={updateField('categoria')}
          invalid={Boolean(errors.categoria)}
          invalidText={errors.categoria}
          required
          disabled={saving}
        >
          <SelectItem disabled value="" text="Selecione uma categoria" />
          {categorias.map((categoria) => (
            <SelectItem key={categoria} value={categoria} text={categoria} />
          ))}
        </Select>

        <ComboBox
          id="servico-responsavel"
          titleText="Responsável"
          placeholder="Selecione ou digite um responsável"
          items={responsaveis}
          selectedItem={form.responsavel || null}
          onChange={({ selectedItem, inputValue }) =>
            setFieldValue(
              'responsavel',
              selectedItem || inputValue || ''
            )
          }
          allowCustomValue
          invalid={Boolean(errors.responsavel)}
          invalidText={errors.responsavel}
          required
          disabled={saving}
        />
      </div>

      <div className="form-grid">
        <Select
          id="servico-projeto"
          labelText="Projeto (opcional)"
          value={form.projeto}
          onChange={updateField('projeto')}
          helperText="Os projetos são gerenciados na página de configurações."
          disabled={saving}
        >
          <SelectItem value="" text="Sem projeto" />
          {projetos.map((projeto) => (
            <SelectItem key={projeto} value={projeto} text={projeto} />
          ))}
        </Select>

        <Select
          id="servico-time-avaliacao"
          labelText="Time de avaliação (opcional)"
          value={form.timeAvaliacao}
          onChange={updateField('timeAvaliacao')}
          disabled={saving}
        >
          <SelectItem value="" text="Não definido" />
          {TIMES_AVALIACAO.map((time) => (
            <SelectItem key={time} value={time} text={time} />
          ))}
        </Select>
      </div>

      <div className="form-grid">
        <Select
          id="servico-status"
          labelText="Status"
          value={form.status}
          onChange={updateField('status')}
          invalid={Boolean(errors.status)}
          invalidText={errors.status}
          required
          disabled={saving}
        >
          {statuses.map((status) => (
            <SelectItem key={status} value={status} text={status} />
          ))}
        </Select>

        <Select
          id="servico-criticidade"
          labelText="Criticidade"
          value={form.criticidade}
          onChange={updateField('criticidade')}
          invalid={Boolean(errors.criticidade)}
          invalidText={errors.criticidade}
          required
          disabled={saving}
        >
          {criticidades.map((criticidade) => (
            <SelectItem
              key={criticidade}
              value={criticidade}
              text={criticidade}
            />
          ))}
        </Select>
      </div>

      <TextInput
        id="servico-data-inicio-planejada"
        type="date"
        labelText="Data planejada de início (opcional)"
        value={form.dataInicioPlanejada}
        onChange={updateField('dataInicioPlanejada')}
        helperText="A baseline do checklist é calculada a partir desta data, usando o SLA em dias úteis de cada tarefa."
        disabled={saving}
      />
    </>
  );
}
