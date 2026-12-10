import { FormGroup, TextInput } from '@carbon/react';
import type { ServiceFormState } from '../../../types';
import type { FieldChangeHandler } from './GeneralStep';

export interface IdentifiersStepProps {
  form: ServiceFormState;
  updateField: FieldChangeHandler;
  saving: boolean;
}

/**
 * Terceira etapa do formulário: identificadores operacionais.
 */
export default function IdentifiersStep({
  form,
  updateField,
  saving,
}: IdentifiersStepProps) {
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
          id="servico-rom"
          labelText="ROM"
          placeholder="Ex.: ROM-001"
          value={form.rom}
          onChange={updateField('rom')}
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
