import { useState } from 'react';
import {
  Button,
  Checkbox,
  IconButton,
  InlineNotification,
  Modal,
  Tag,
  TextArea,
  TextInput,
  Tile,
} from '@carbon/react';
import { Add, TrashCan, WarningAlt } from '@carbon/icons-react';
import { api } from '../api.js';
import { formatDateOnly, formatDateTime } from '../utils.js';

const EMPTY_FORM = { motivo: '', prazo: '', retornoCampo: false };

function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${now.getFullYear()}-${month}-${day}`;
}

function statusInfo(item, today) {
  if (item.status === 'Resolvida') {
    return { label: 'Resolvida', type: 'green', overdue: false };
  }
  if (item.prazo && item.prazo < today) {
    return { label: 'Vencida', type: 'red', overdue: true };
  }

  return { label: 'Pendente', type: 'magenta', overdue: false };
}

/**
 * Seção de rejeições de um serviço.
 */
export default function RejectionsSection({ service, onUpdated }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState(null);
  const rejeicoes = Array.isArray(service.rejeicoes) ? service.rejeicoes : [];
  const today = todayISO();
  const pendentes = rejeicoes.filter((item) => item.status !== 'Resolvida');
  const vencidas = pendentes.filter(
    (item) => item.prazo && item.prazo < today
  );
  const ordenadas = [...rejeicoes].sort((a, b) => {
    const aResolvida = a.status === 'Resolvida';
    const bResolvida = b.status === 'Resolvida';

    if (aResolvida !== bResolvida) {
      return aResolvida ? 1 : -1;
    }
    if (!aResolvida) {
      return String(a.prazo || '').localeCompare(String(b.prazo || ''));
    }
    return String(b.resolvidoEm || '').localeCompare(String(a.resolvidoEm || ''));
  });

  const updateField = (field) => (event) => {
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

  const handleSubmit = async (event) => {
    if (event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
    if (saving) {
      return;
    }

    const nextErrors = {};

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
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async (item) => {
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
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
      });
    } finally {
      setBusyId('');
    }
  };

  const handleRemove = async (item) => {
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
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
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
            <InlineNotification
              kind={feedback.kind}
              lowContrast
              title={feedback.title}
              subtitle={feedback.subtitle}
              onCloseButtonClick={() => setFeedback(null)}
            />
          </div>
        )}

        {ordenadas.length === 0 ? (
          <p className="rejections-empty">
            Nenhuma rejeição registrada para este serviço.
          </p>
        ) : (
          <ul className="rejection-list">
            {ordenadas.map((item) => {
              const status = statusInfo(item, today);

              return (
                <li className="rejection-item" key={item.id}>
                  <div className="rejection-item__main">
                    <div className="rejection-item__top">
                      <Tag type={status.type} size="sm">
                        {status.label}
                      </Tag>
                      {item.retornoCampo && (
                        <Tag type="blue" size="sm">
                          Retorno a campo
                        </Tag>
                      )}
                      <span className="rejection-item__deadline">
                        Prazo: {formatDateOnly(item.prazo)}
                      </span>
                    </div>
                    <p className="rejection-item__reason">{item.motivo}</p>
                    {item.status === 'Resolvida' && item.resolvidoEm && (
                      <span className="rejection-item__meta">
                        Resolvida em {formatDateTime(item.resolvidoEm)}
                      </span>
                    )}
                  </div>
                  <div className="rejection-item__actions">
                    {item.status !== 'Resolvida' && (
                      <Button
                        size="sm"
                        kind="ghost"
                        disabled={Boolean(busyId)}
                        onClick={() => handleResolve(item)}
                      >
                        Resolver
                      </Button>
                    )}
                    <IconButton
                      label={`Remover rejeição: ${item.motivo}`}
                      kind="ghost"
                      size="sm"
                      disabled={Boolean(busyId)}
                      onClick={() => handleRemove(item)}
                    >
                      <TrashCan />
                    </IconButton>
                  </div>
                </li>
              );
            })}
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
            onChange={(event, { checked }) =>
              setForm((current) => ({ ...current, retornoCampo: checked }))
            }
          />
        </div>
      </Modal>
    </>
  );
}
