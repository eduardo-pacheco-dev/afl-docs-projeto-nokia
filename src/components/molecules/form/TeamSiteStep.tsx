import { ComboBox, FormGroup, TextInput } from '@carbon/react';
import { optionsWithCurrent } from '../../../domain/service';
import type { ServiceFormStepProps } from './GeneralStep';

/**
 * Segunda etapa do formulário: responsáveis técnicos, site e coordenadas.
 */
export default function TeamSiteStep({
  form,
  errors,
  updateField,
  setFieldValue,
  saving,
  config,
}: ServiceFormStepProps) {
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
            setFieldValue(
              'responsavelTecnico',
              selectedItem || inputValue || ''
            )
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
            setFieldValue(
              'responsavelAnalista',
              selectedItem || inputValue || ''
            )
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
            helperText={
              'Aceita decimal ou graus. Ex.: -23.5505 ou 23°33\'01.8"S. Entre -90 e 90.'
            }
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
            helperText={
              'Aceita decimal ou graus. Ex.: -46.6333 ou 46°38\'00.0"W. Entre -180 e 180.'
            }
            invalid={Boolean(errors.longitude)}
            invalidText={errors.longitude}
            disabled={saving}
          />
        </div>
      </FormGroup>
    </>
  );
}
