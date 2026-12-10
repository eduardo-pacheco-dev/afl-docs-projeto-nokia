import { useState, type ComponentType, type FormEvent, type ReactNode } from 'react';
import {
  Button,
  ComboBox,
  InlineNotification,
  TextArea,
  TextInput,
} from '@carbon/react';
import { Edit } from '@carbon/icons-react';
import { api } from '../../api';
import {
  optionsWithCurrent,
  serviceToFormState,
  toServicePayload,
  validateServiceFields,
} from '../../domain/service';
import type {
  Service,
  ServiceFormErrors,
  ServiceFormField,
  ServiceFormState,
} from '../../types';
import { getErrorMessage } from '../../utils';
import DetailsCard from '../atoms/DetailsCard';

export interface EditableSectionField {
  name: ServiceFormField;
  label: string;
  placeholder?: string;
  helperText?: string;
  maxLength?: number;
  maxCount?: number;
  multiline?: boolean;
  rows?: number;
  /** Sugestões exibidas em um ComboBox; o usuário ainda pode digitar. */
  options?: string[];
}

export interface EditableSectionProps {
  service: Service;
  title: string;
  icon?: ComponentType<{ size?: number; className?: string }>;
  fields: EditableSectionField[];
  onUpdated: (service: Service) => void;
  children: ReactNode;
}

/**
 * Cartão de detalhes com edição inline. Ao editar, apenas os campos da seção
 * são alterados; os demais valores do serviço são preservados.
 */
export default function EditableSection({
  service,
  title,
  icon,
  fields,
  onUpdated,
  children,
}: EditableSectionProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ServiceFormState>(() =>
    serviceToFormState(service)
  );
  const [errors, setErrors] = useState<ServiceFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const startEditing = () => {
    setForm(serviceToFormState(service));
    setErrors({});
    setError('');
    setEditing(true);
  };

  const cancelEditing = () => {
    if (saving) {
      return;
    }

    setEditing(false);
    setError('');
    setErrors({});
  };

  const setValue = (field: ServiceFormField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }

      return { ...current, [field]: undefined };
    });
  };

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();

    if (saving) {
      return;
    }

    // Parte sempre do serviço mais recente e aplica apenas os campos desta
    // seção, para não sobrescrever alterações feitas em outras seções.
    const merged = serviceToFormState(service);

    fields.forEach((field) => {
      merged[field.name] = form[field.name];
    });

    const nextErrors = validateServiceFields(
      fields.map((field) => field.name),
      merged
    );
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const updated = await api.atualizar(service.id, toServicePayload(merged));
      onUpdated(updated);
      setEditing(false);
    } catch (caught) {
      setError(
        getErrorMessage(caught, 'Não foi possível salvar as alterações.')
      );
    } finally {
      setSaving(false);
    }
  };

  const renderField = (field: EditableSectionField) => {
    const id = `secao-${service.id}-${field.name}`;

    if (field.options) {
      return (
        <ComboBox
          key={field.name}
          id={id}
          titleText={field.label}
          placeholder={field.placeholder || 'Selecione ou digite'}
          items={optionsWithCurrent(field.options, form[field.name])}
          selectedItem={form[field.name] || null}
          onChange={({ selectedItem, inputValue }) =>
            setValue(field.name, selectedItem || inputValue || '')
          }
          allowCustomValue
          disabled={saving}
        />
      );
    }

    if (field.multiline) {
      return (
        <TextArea
          key={field.name}
          id={id}
          labelText={field.label}
          placeholder={field.placeholder}
          value={form[field.name]}
          onChange={(event) => setValue(field.name, event.target.value)}
          rows={field.rows || 3}
          maxCount={field.maxCount}
          enableCounter={Boolean(field.maxCount)}
          disabled={saving}
        />
      );
    }

    return (
      <TextInput
        key={field.name}
        id={id}
        labelText={field.label}
        placeholder={field.placeholder}
        helperText={field.helperText}
        value={form[field.name]}
        onChange={(event) => setValue(field.name, event.target.value)}
        maxLength={field.maxLength}
        invalid={Boolean(errors[field.name])}
        invalidText={errors[field.name]}
        disabled={saving}
      />
    );
  };

  return (
    <DetailsCard
      title={title}
      icon={icon}
      action={
        editing ? undefined : (
          <Button
            kind="ghost"
            size="sm"
            renderIcon={Edit}
            onClick={startEditing}
          >
            Editar
          </Button>
        )
      }
    >
      {editing ? (
        <form
          className="section-form"
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
        >
          {error && (
            <InlineNotification
              className="section-form__notification"
              kind="error"
              lowContrast
              hideCloseButton
              title="Não foi possível salvar"
              subtitle={error}
            />
          )}

          <div className="section-form__fields">
            {fields.map(renderField)}
          </div>

          <div className="section-form__actions">
            <Button kind="primary" size="sm" type="submit" disabled={saving}>
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
            <Button
              kind="secondary"
              size="sm"
              type="button"
              onClick={cancelEditing}
              disabled={saving}
            >
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        children
      )}
    </DetailsCard>
  );
}
