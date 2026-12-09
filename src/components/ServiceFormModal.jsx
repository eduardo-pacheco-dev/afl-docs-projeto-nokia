import { useEffect, useState } from 'react';
import {
  ComboBox,
  FormGroup,
  InlineNotification,
  Modal,
  ProgressIndicator,
  ProgressStep,
  Select,
  SelectItem,
  TextArea,
  TextInput,
} from '@carbon/react';
import {
  EMPTY_SERVICE,
} from '../constants.js';
import { parseCoordinateInput } from '../utils.js';

const STEPS = [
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

function toFormState(service, config) {
  const statusPadrao = config.status[0] || 'Ativo';
  const criticidadePadrao = config.criticidades[0] || 'Média';

  if (!service) {
    return {
      ...EMPTY_SERVICE,
      status: statusPadrao,
      criticidade: criticidadePadrao,
    };
  }

  return {
    nome: service.nome || '',
    descricao: service.descricao || '',
    categoria: service.categoria || '',
    responsavel: service.responsavel || '',
    status: service.status || statusPadrao,
    criticidade: service.criticidade || criticidadePadrao,
    aflCode: service.aflCode || '',
    oc: service.oc || '',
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
    latitude: service.latitude || '',
    longitude: service.longitude || '',
  };
}

function optionsWithCurrent(options, current) {
  if (!current || options.includes(current)) {
    return options;
  }
  return [...options, current];
}

function toPayload(form) {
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

function validate(form) {
  const errors = {};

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

function validateStep(stepIndex, form) {
  const allErrors = validate(form);
  const fields = STEPS[stepIndex].fields;

  return Object.fromEntries(
    Object.entries(allErrors).filter(([field]) => fields.includes(field))
  );
}

function GeneralStep({ form, errors, updateField, setFieldValue, saving, config }) {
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
            setFieldValue('responsavel', selectedItem || inputValue || '')
          }
          allowCustomValue
          invalid={Boolean(errors.responsavel)}
          invalidText={errors.responsavel}
          required
          disabled={saving}
        />
      </div>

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
    </>
  );
}

function TeamSiteStep({
  form,
  errors,
  updateField,
  setFieldValue,
  saving,
  config,
}) {
  const responsaveisTecnicos = optionsWithCurrent(
    config.responsaveisTecnicos || [],
    form.responsavelTecnico
  );
  const responsaveisAnalistas = optionsWithCurrent(
    config.responsaveisAnalistas || [],
    form.responsavelAnalista
  );

  return (
    <>
      <div className="form-grid">
        <ComboBox
          id="servico-responsavel-tecnico"
          titleText="Responsável técnico (opcional)"
          placeholder="Selecione ou digite um responsável"
          items={responsaveisTecnicos}
          selectedItem={form.responsavelTecnico || null}
          onChange={({ selectedItem, inputValue }) =>
            setFieldValue('responsavelTecnico', selectedItem || inputValue || '')
          }
          allowCustomValue
          disabled={saving}
        />

        <ComboBox
          id="servico-responsavel-analista"
          titleText="Responsável analista (opcional)"
          placeholder="Selecione ou digite um responsável"
          items={responsaveisAnalistas}
          selectedItem={form.responsavelAnalista || null}
          onChange={({ selectedItem, inputValue }) =>
            setFieldValue('responsavelAnalista', selectedItem || inputValue || '')
          }
          allowCustomValue
          disabled={saving}
        />
      </div>

      <FormGroup
        className="form-section"
        legendText="Site e detentora (opcional)"
      >
        <div className="form-grid">
          <TextInput
            id="servico-site-id"
            labelText="Site Id"
            placeholder="Ex.: SITE-SP-001"
            value={form.siteId}
            onChange={updateField('siteId')}
            maxLength={80}
            disabled={saving}
          />

          <TextInput
            id="servico-end-id"
            labelText="End Id"
            placeholder="Ex.: END-SP-1001"
            value={form.endId}
            onChange={updateField('endId')}
            maxLength={80}
            disabled={saving}
          />

          <TextInput
            id="servico-id-detentora"
            labelText="ID Detentora"
            placeholder="Ex.: DET-001"
            value={form.idDetentora}
            onChange={updateField('idDetentora')}
            maxLength={80}
            disabled={saving}
          />

          <TextInput
            id="servico-detentora"
            labelText="Detentora"
            placeholder="Ex.: Nokia"
            value={form.detentora}
            onChange={updateField('detentora')}
            maxLength={120}
            disabled={saving}
          />
        </div>
      </FormGroup>

      <FormGroup
        className="form-section"
        legendText="Coordenadas do site (opcional)"
      >
        <div className="form-grid">
          <TextInput
            id="servico-latitude"
            labelText="Latitude"
            placeholder={`Ex.: -23.5505 ou 23°33'01.8"S`}
            value={form.latitude}
            onChange={updateField('latitude')}
            maxLength={40}
            helperText={'Aceita decimal ou graus. Ex.: -23.5505 ou 23°33\'01.8"S. Entre -90 e 90.'}
            invalid={Boolean(errors.latitude)}
            invalidText={errors.latitude}
            disabled={saving}
          />

          <TextInput
            id="servico-longitude"
            labelText="Longitude"
            placeholder={`Ex.: -46.6333 ou 46°38'00.0"W`}
            value={form.longitude}
            onChange={updateField('longitude')}
            maxLength={40}
            helperText={'Aceita decimal ou graus. Ex.: -46.6333 ou 46°38\'00.0"W. Entre -180 e 180.'}
            invalid={Boolean(errors.longitude)}
            invalidText={errors.longitude}
            disabled={saving}
          />
        </div>
      </FormGroup>
    </>
  );
}

function IdentifiersStep({ form, updateField, saving }) {
  return (
    <FormGroup
      className="form-section"
      legendText="Identificadores (opcional)"
    >
      <div className="form-grid">
        <TextInput
          id="servico-afl-code"
          labelText="AFL Code"
          placeholder="Ex.: AFL-001"
          value={form.aflCode}
          onChange={updateField('aflCode')}
          maxLength={80}
          disabled={saving}
        />

        <TextInput
          id="servico-oc"
          labelText="OC (Ordem Complexa)"
          placeholder="Ex.: OC-2026-001"
          value={form.oc}
          onChange={updateField('oc')}
          maxLength={80}
          disabled={saving}
        />

        <TextInput
          id="servico-os-fam-entrega"
          labelText="OS FAM Entrega"
          placeholder="Ex.: OS-450001"
          value={form.osFamEntrega}
          onChange={updateField('osFamEntrega')}
          maxLength={80}
          disabled={saving}
        />

        <TextInput
          id="servico-os-fam-instalacao"
          labelText="OS FAM Instalação"
          placeholder="Ex.: OS-450002"
          value={form.osFamInstalacao}
          onChange={updateField('osFamInstalacao')}
          maxLength={80}
          disabled={saving}
        />

        <TextInput
          id="servico-os-fam-panoramica"
          labelText="OS FAM Panorâmica"
          placeholder="Ex.: OS-450003"
          value={form.osFamPanoramica}
          onChange={updateField('osFamPanoramica')}
          maxLength={80}
          disabled={saving}
        />
      </div>
    </FormGroup>
  );
}

/**
 * Modal de criação e edição de serviços em etapas.
 */
export default function ServiceFormModal({
  open,
  service,
  saving,
  error,
  onClose,
  onSubmit,
  config,
}) {
  const isEdit = Boolean(service);
  const [form, setForm] = useState(() => toFormState(service, config));
  const [errors, setErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (open) {
      setForm(toFormState(service, config));
      setErrors({});
      setCurrentStep(0);
    }
  }, [open, service, config]);

  const setFieldValue = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }
      return { ...current, [field]: undefined };
    });
  };

  const updateField = (field) => (event) => {
    setFieldValue(field, event.target.value);
  };

  const isLastStep = currentStep === STEPS.length - 1;

  const handlePrimary = (event) => {
    if (event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
    if (saving) {
      return;
    }

    if (!isLastStep) {
      const stepErrors = validateStep(currentStep, form);
      setErrors(stepErrors);

      if (Object.keys(stepErrors).length > 0) {
        return;
      }

      setErrors({});
      setCurrentStep((step) => step + 1);
      return;
    }

    const payload = toPayload(form);
    const nextErrors = validate(payload);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setCurrentStep(0);
      return;
    }

    onSubmit(payload);
  };

  const handleSecondary = () => {
    if (saving) {
      return;
    }

    if (currentStep === 0) {
      onClose();
      return;
    }

    setErrors({});
    setCurrentStep((step) => step - 1);
  };

  const handleStepChange = (index) => {
    if (saving || index >= currentStep) {
      return;
    }

    setErrors({});
    setCurrentStep(index);
  };

  const primaryButtonText = isLastStep
    ? isEdit
      ? 'Salvar alterações'
      : 'Criar serviço'
    : 'Próximo';

  return (
    <Modal
      open={open}
      modalHeading={isEdit ? 'Editar serviço' : 'Novo serviço'}
      modalLabel="Catálogo de serviços"
      primaryButtonText={primaryButtonText}
      secondaryButtonText={currentStep === 0 ? 'Cancelar' : 'Voltar'}
      onRequestClose={onClose}
      onRequestSubmit={handlePrimary}
      onSecondarySubmit={handleSecondary}
      primaryButtonDisabled={saving}
      shouldSubmitOnEnter
      hasScrollingContent
      size="md"
      selectorPrimaryFocus="#servico-nome"
    >
      {error && (
        <InlineNotification
          className="form-notification"
          kind="error"
          lowContrast
          hideCloseButton
          title="Não foi possível salvar"
          subtitle={error}
        />
      )}

      <ProgressIndicator
        className="service-steps"
        currentIndex={currentStep}
        spaceEqually
        onChange={handleStepChange}
        aria-label="Etapas do cadastro de serviço"
      >
        {STEPS.map((step, index) => (
          <ProgressStep
            key={step.label}
            label={step.label}
            disabled={saving || index > currentStep}
            invalid={index === 0 && Object.keys(errors).length > 0}
          />
        ))}
      </ProgressIndicator>

      <div className="service-form">
        {currentStep === 0 && (
          <GeneralStep
            form={form}
            errors={errors}
            updateField={updateField}
            setFieldValue={setFieldValue}
            saving={saving}
            config={config}
          />
        )}
        {currentStep === 1 && (
          <TeamSiteStep
            form={form}
            errors={errors}
            updateField={updateField}
            setFieldValue={setFieldValue}
            saving={saving}
            config={config}
          />
        )}
        {currentStep === 2 && (
          <IdentifiersStep
            form={form}
            updateField={updateField}
            saving={saving}
          />
        )}
      </div>
    </Modal>
  );
}
