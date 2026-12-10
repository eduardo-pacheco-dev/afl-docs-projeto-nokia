import { useState } from 'react';
import {
  Button,
  Checkbox,
  Modal,
  Tag,
  TextArea,
  TextInput,
  Tile,
} from '@carbon/react';
import { Add, WarningAlt } from '@carbon/icons-react';
import { api } from '../../api';
import { sortRejections } from '../../domain/rejection';
import type {
  Feedback,
  Rejection,
  RejectionPayload,
  Service,
} from '../../types';
import { getErrorMessage, todayIso } from '../../utils';
import FeedbackNotice from '../atoms/FeedbackNotice';
import RejectionItem from '../molecules/RejectionItem';

const EMPTY_FORM: RejectionPayload = {
  motivo: '',
  prazo: '',
  retornoCampo: false,
};

type RejectionFormErrors = Partial<Record<'motivo' | 'prazo', string>>;

export interface RejectionsSectionProps {
  service: Service;
  onUpdated: (service: Service) => void;
}

/**
 * Seção de rejeições de um serviço.
 */
export default function RejectionsSection({
  service,
  onUpdated,
}: RejectionsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<RejectionPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<RejectionFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const rejeicoes = Array.isArray(service.rejeicoes)
    ? service.rejeicoes
    : [];
  const today = todayIso();
  const pendentes = rejeicoes.filter((item) => item.status !== 'Resolvida');
  const vencidas = pendentes.filter(
    (item) => item.prazo && item.prazo < today
  );
  const ordenadas = sortRejections(rejeicoes);

  const updateField =
    (field: 'motivo' | 'prazo') =>
    (event: { target: { value: string } }) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    };

  const openModal = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) {
      return;
    }

    setModalOpen(false);
    setErrors({});
  };

  const handleSubmit = async (event?: { preventDefault?: () => void }) => {
    event?.preventDefault?.();

    if (saving) {
      return;
    }

    const nextErrors: RejectionFormErrors = {};

    if (!form.motivo.trim()) {
      nextErrors.motivo = 'Informe o motivo da rejeição.';
    }
    if (!form.prazo) {
      nextErrors.prazo = 'Informe o prazo de resolução.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setFeedback(null);

    try {
      setSaving(true);
      const updated = await api.adicionarRejeicao(service.id, {
        motivo: form.motivo.trim(),
        prazo: form.prazo,
        retornoCampo: form.retornoCampo,
      });

      onUpdated(updated);
      setForm(EMPTY_FORM);
      setModalOpen(false);
      setFeedback({
        kind: 'success',
        title: 'Rejeição registrada',
        subtitle: 'A rejeição foi adicionada à lista do serviço.',
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível registrar a rejeição',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em alguns instantes.'
        ),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async (item: Rejection) => {
    setFeedback(null);

    try {
      setBusyId(item.id);
      const updated = await api.resolverRejeicao(service.id, item.id);

      onUpdated(updated);
      setFeedback({
        kind: 'success',
        title: 'Rejeição resolvida',
        subtitle: 'A rejeição foi marcada como resolvida.',
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível resolver a rejeição',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em alguns instantes.'
        ),
      });
    } finally {
      setBusyId('');
    }
  };

  const handleRemove = async (item: Rejection) => {
    const confirmado = window.confirm(
      `Remover a rejeição “${item.motivo}”?`
    );

    if (!confirmado) {
      return;
    }

    setFeedback(null);

    try {
      setBusyId(item.id);
      const updated = await api.removerRejeicao(service.id, item.id);

      onUpdated(updated);
      setFeedback({
        kind: 'success',
        title: 'Rejeição removida',
        subtitle: 'A rejeição foi removida do serviço.',
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível remover a rejeição',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em alguns instantes.'
        ),
      });
    } finally {
      setBusyId('');
    }
  };

  return (
    <>
      <Tile className="details-card rejections-card">
        <div className="rejections-header">
          <div className="details-card__header">
            <WarningAlt size={20} className="details-card__icon" />
            <h2 className="details-card__title">Rejeições</h2>
          </div>
          <Button
            size="sm"
            kind="tertiary"
            renderIcon={Add}
            onClick={openModal}
          >
            Registrar rejeição
          </Button>
        </div>

        <div className="rejections-summary">
          <span>
            {pendentes.length} pendente{pendentes.length === 1 ? '' : 's'} ·{' '}
            {rejeicoes.length - pendentes.length} resolvida
            {rejeicoes.length - pendentes.length === 1 ? '' : 's'}
          </span>
          {vencidas.length > 0 && (
            <Tag type="red" size="sm">
              {vencidas.length} vencida{vencidas.length === 1 ? '' : 's'}
            </Tag>
          )}
        </div>

        {feedback && (
          <div className="rejections-feedback">
            <FeedbackNotice
              feedback={feedback}
              onClose={() => setFeedback(null)}
            />
          </div>
        )}

        {ordenadas.length === 0 ? (
          <p className="rejections-empty">
            Nenhuma rejeição registrada para este serviço.
          </p>
        ) : (
          <ul className="rejection-list">
            {ordenadas.map((item) => (
              <RejectionItem
                key={item.id}
                rejection={item}
                today={today}
                busy={Boolean(busyId)}
                onResolve={handleResolve}
                onRemove={handleRemove}
              />
            ))}
          </ul>
        )}
      </Tile>

      <Modal
        open={modalOpen}
        modalHeading="Registrar rejeição"
        modalLabel="Rejeições do serviço"
        primaryButtonText={saving ? 'Salvando…' : 'Adicionar'}
        secondaryButtonText="Cancelar"
        onRequestClose={closeModal}
        onRequestSubmit={handleSubmit}
        primaryButtonDisabled={saving}
        hasScrollingContent
        size="sm"
        selectorPrimaryFocus="#rejeicao-motivo"
      >
        <div className="rejection-modal-form">
          <TextArea
            id="rejeicao-motivo"
            labelText="Motivo da rejeição"
            placeholder="Descreva o motivo da rejeição."
            value={form.motivo}
            onChange={updateField('motivo')}
            maxCount={500}
            enableCounter
            rows={3}
            invalid={Boolean(errors.motivo)}
            invalidText={errors.motivo}
            disabled={saving}
          />
          <TextInput
            id="rejeicao-prazo"
            type="date"
            labelText="Prazo de resolução"
            value={form.prazo}
            onChange={updateField('prazo')}
            invalid={Boolean(errors.prazo)}
            invalidText={errors.prazo}
            disabled={saving}
          />
          <Checkbox
            id="rejeicao-retorno"
            labelText="Necessita retorno a campo"
            checked={form.retornoCampo}
            disabled={saving}
            onChange={(_event, { checked }) =>
              setForm((current) => ({ ...current, retornoCampo: checked }))
            }
          />
        </div>
      </Modal>
    </>
  );
}
