import { useEffect, useState } from 'react';
import {
  InlineNotification,
  Modal,
  ProgressIndicator,
  ProgressStep,
} from '@carbon/react';
import type {
  AppConfig,
  Service,
  ServiceFormErrors,
  ServiceFormField,
  ServiceFormState,
  ServicePayload,
} from '../../types';
import {
  SERVICE_FORM_STEPS,
  toFormState,
  toServicePayload,
  validateServiceForm,
  validateServiceStep,
} from '../../domain/service';
import GeneralStep from '../molecules/form/GeneralStep';
import TeamSiteStep from '../molecules/form/TeamSiteStep';
import IdentifiersStep from '../molecules/form/IdentifiersStep';

export interface ServiceFormModalProps {
  open: boolean;
  service: Service | null;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (payload: ServicePayload) => void;
  config: AppConfig;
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
}: ServiceFormModalProps) {
  const isEdit = Boolean(service);
  const [form, setForm] = useState<ServiceFormState>(() =>
    toFormState(service, config)
  );
  const [errors, setErrors] = useState<ServiceFormErrors>({});
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (open) {
      setForm(toFormState(service, config));
      setErrors({});
      setCurrentStep(0);
    }
  }, [open, service, config]);

  const setFieldValue = (field: ServiceFormField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }

      return { ...current, [field]: undefined };
    });
  };

  const updateField =
    (field: ServiceFormField) =>
    (event: { target: { value: string } }) => {
      setFieldValue(field, event.target.value);
    };

  const isLastStep = currentStep === SERVICE_FORM_STEPS.length - 1;

  const handlePrimary = (event?: { preventDefault?: () => void }) => {
    event?.preventDefault?.();

    if (saving) {
      return;
    }

    if (!isLastStep) {
      const stepErrors = validateServiceStep(currentStep, form);
      setErrors(stepErrors);

      if (Object.keys(stepErrors).length > 0) {
        return;
      }

      setErrors({});
      setCurrentStep((step) => step + 1);
      return;
    }

    const payload = toServicePayload(form);
    const nextErrors = validateServiceForm(payload);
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

  const handleStepChange = (index: number) => {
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
        {SERVICE_FORM_STEPS.map((step, index) => (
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
