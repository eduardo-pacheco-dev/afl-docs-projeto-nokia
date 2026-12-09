import { useEffect, useState } from 'react';
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  Grid,
  IconButton,
  InlineNotification,
  Loading,
  Modal,
  PageHeader,
  TextArea,
  TextInput,
  Tile,
} from '@carbon/react';
import {
  Add,
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  TrashCan,
} from '@carbon/icons-react';
import { api } from '../api.js';
import { formatDateOnly, formatDateTime } from '../utils.js';

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];

function pad(value) {
  return String(value).padStart(2, '0');
}

function toISO(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function isWeekend(value) {
  const [year, month, day] = value.split('-').map(Number);
  const diaSemana = new Date(
    Date.UTC(year, month - 1, day)
  ).getUTCDay();

  return diaSemana === 0 || diaSemana === 6;
}

function buildWeeks(year, month) {
  const first = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0).getDate();
  let leading = (first.getDay() + 6) % 7;

  if (leading > 4) {
    leading = 0;
  }

  const cells = [];

  for (let index = 0; index < leading; index += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= lastDay; day += 1) {
    const diaSemana = new Date(year, month, day).getDay();

    if (diaSemana >= 1 && diaSemana <= 5) {
      cells.push({ day, iso: toISO(year, month, day) });
    }
  }

  while (cells.length % 5 !== 0) {
    cells.push(null);
  }

  const weeks = [];

  for (let index = 0; index < cells.length; index += 5) {
    weeks.push(cells.slice(index, index + 5));
  }

  return weeks;
}

function EventModal({
  open,
  date,
  serviceId,
  onClose,
  onCreated,
}) {
  const [form, setForm] = useState({ titulo: '', descricao: '', data: date });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm({ titulo: '', descricao: '', data: date });
      setError('');
      setSaving(false);
    }
  }, [open, date]);

  if (!open) {
    return null;
  }

  const submit = async (event) => {
    if (event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
    if (saving) {
      return;
    }

    if (!form.titulo.trim()) {
      setError('Informe o título da atividade.');
      return;
    }
    if (!form.data) {
      setError('Informe a data da atividade.');
      return;
    }
    if (isWeekend(form.data)) {
      setError('O cronograma aceita apenas atividades de segunda a sexta.');
      return;
    }

    setError('');
    setSaving(true);

    try {
      const updated = await api.adicionarEventoCronograma(serviceId, {
        titulo: form.titulo.trim(),
        descricao: form.descricao.trim(),
        data: form.data,
      });

      onCreated(updated);
      onClose();
    } catch (caught) {
      setError(
        caught && caught.message
          ? caught.message
          : 'Não foi possível adicionar a atividade.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      modalHeading="Nova atividade"
      modalLabel="Cronograma"
      primaryButtonText={saving ? 'Salvando…' : 'Adicionar atividade'}
      secondaryButtonText="Cancelar"
      onRequestClose={onClose}
      onRequestSubmit={submit}
      primaryButtonDisabled={saving}
      hasScrollingContent
      size="sm"
      selectorPrimaryFocus="#cronograma-titulo"
    >
      <div className="schedule-modal-form">
        {error && (
          <InlineNotification
            kind="error"
            lowContrast
            title="Não foi possível adicionar"
            subtitle={error}
            onCloseButtonClick={() => setError('')}
          />
        )}

        <TextInput
          id="cronograma-titulo"
          labelText="Título da atividade"
          placeholder="Ex.: Instalação no site"
          value={form.titulo}
          onChange={(event) => {
            setForm((current) => ({
              ...current,
              titulo: event.target.value,
            }));
            setError('');
          }}
          maxLength={160}
          disabled={saving}
        />

        <TextInput
          id="cronograma-data"
          type="date"
          labelText="Data"
          value={form.data}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              data: event.target.value,
            }))
          }
          invalid={Boolean(form.data && isWeekend(form.data))}
          invalidText="Escolha um dia de segunda a sexta."
          disabled={saving}
        />

        <TextArea
          id="cronograma-descricao"
          labelText="Descrição (opcional)"
          placeholder="Detalhe a atividade do cronograma."
          value={form.descricao}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              descricao: event.target.value,
            }))
          }
          maxCount={500}
          enableCounter
          rows={3}
          disabled={saving}
        />
      </div>
    </Modal>
  );
}

function EventDetailsModal({
  evento,
  serviceId,
  onClose,
  onRemoved,
}) {
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRemoving(false);
    setError('');
  }, [evento && evento.id]);

  if (!evento) {
    return null;
  }

  const remove = async () => {
    if (removing) {
      return;
    }

    setError('');
    setRemoving(true);

    try {
      const updated = await api.removerEventoCronograma(
        serviceId,
        evento.id
      );

      onRemoved(updated);
      onClose();
    } catch (caught) {
      setError(
        caught && caught.message
          ? caught.message
          : 'Não foi possível remover a atividade.'
      );
    } finally {
      setRemoving(false);
    }
  };

  return (
    <Modal
      open={Boolean(evento)}
      danger
      modalHeading={evento.titulo}
      modalLabel={`Cronograma · ${formatDateOnly(evento.data)}`}
      primaryButtonText={removing ? 'Removendo…' : 'Remover atividade'}
      secondaryButtonText="Fechar"
      onRequestClose={onClose}
      onRequestSubmit={remove}
      primaryButtonDisabled={removing}
      size="sm"
    >
      {error && (
        <InlineNotification
          kind="error"
          lowContrast
          title="Não foi possível remover"
          subtitle={error}
          onCloseButtonClick={() => setError('')}
        />
      )}
      {evento.descricao ? (
        <p className="schedule-event-details">
          {evento.descricao}
        </p>
      ) : (
        <p className="schedule-event-details">
          Sem descrição cadastrada.
        </p>
      )}
      <p className="schedule-event-details__meta">
        Criada em {formatDateTime(evento.criadoEm)}
      </p>
    </Modal>
  );
}

/**
 * Página de cronograma de um serviço, com calendário de segunda a sexta.
 */
export default function ServiceSchedulePage({
  service,
  loading,
  onBack,
  onServiceUpdated,
}) {
  const today = new Date();
  const [cursor, setCursor] = useState({
    year: today.getFullYear(),
    month: today.getMonth(),
  });
  const [addDate, setAddDate] = useState('');
  const [eventoSelecionado, setEventoSelecionado] = useState(null);

  if (!service && loading) {
    return (
      <Grid className="app-grid">
        <Column sm={4} md={8} lg={16}>
          <div className="details-loading">
            <Loading
              description="Carregando cronograma..."
              withOverlay={false}
            />
          </div>
        </Column>
      </Grid>
    );
  }

  if (!service) {
    return (
      <>
        <PageHeader>
          <PageHeader.BreadcrumbBar>
            <Breadcrumb aria-label="Navegação do cronograma" noTrailingSlash>
              <BreadcrumbItem href="#/servicos">Serviços</BreadcrumbItem>
              <BreadcrumbItem isCurrentPage>Cronograma</BreadcrumbItem>
            </Breadcrumb>
          </PageHeader.BreadcrumbBar>
          <PageHeader.Content title="Cronograma">
            <PageHeader.ContentText subtitle="Serviço não encontrado." />
          </PageHeader.Content>
        </PageHeader>
        <Grid className="app-grid">
          <Column sm={4} md={8} lg={16}>
            <Tile className="details-empty">
              <InlineNotification
                kind="error"
                lowContrast
                title="Serviço não encontrado"
                subtitle="O serviço pode ter sido removido ou o endereço está incorreto."
              />
              <Button kind="tertiary" onClick={onBack}>
                Voltar para serviços
              </Button>
            </Tile>
          </Column>
        </Grid>
      </>
    );
  }

  const weeks = buildWeeks(cursor.year, cursor.month);
  const eventosPorData = {};

  (Array.isArray(service.cronograma) ? service.cronograma : []).forEach(
    (evento) => {
      if (!eventosPorData[evento.data]) {
        eventosPorData[evento.data] = [];
      }
      eventosPorData[evento.data].push(evento);
    }
  );

  const totalMes = Object.keys(eventosPorData).filter((data) =>
    data.startsWith(
      `${cursor.year}-${pad(cursor.month + 1)}`
    )
  ).reduce((total, data) => total + eventosPorData[data].length, 0);

  const mudarMes = (delta) => {
    setCursor((current) => {
      let month = current.month + delta;
      let year = current.year;

      if (month < 0) {
        month = 11;
        year -= 1;
      }
      if (month > 11) {
        month = 0;
        year += 1;
      }

      return { year, month };
    });
  };

  const irParaHoje = () => {
    const agora = new Date();

    setCursor({ year: agora.getFullYear(), month: agora.getMonth() });
  };

  return (
    <>
      <PageHeader className="details-header">
        <PageHeader.BreadcrumbBar>
          <Breadcrumb aria-label="Navegação do cronograma" noTrailingSlash>
            <BreadcrumbItem href="#/servicos">Serviços</BreadcrumbItem>
            <BreadcrumbItem
              href={`#/servicos/${encodeURIComponent(service.id)}`}
            >
              Detalhes
            </BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>Cronograma</BreadcrumbItem>
          </Breadcrumb>
        </PageHeader.BreadcrumbBar>

        <PageHeader.Content
          title="Cronograma"
          pageActions={
            <div className="details-actions page-header-action">
              <Button
                kind="tertiary"
                renderIcon={ArrowLeft}
                onClick={onBack}
              >
                Voltar para detalhes
              </Button>
            </div>
          }
        >
          <PageHeader.ContentText
            subtitle={`${service.nome} · apenas segunda a sexta`}
          />
          <div className="details-header__meta">
            <div className="details-header__meta-item">
              <span className="details-header__meta-label">Mês</span>
              <span className="details-header__meta-value">
                {MONTHS[cursor.month]} de {cursor.year}
              </span>
            </div>
            <div className="details-header__meta-item">
              <span className="details-header__meta-label">
                Atividades no mês
              </span>
              <span className="details-header__meta-value">{totalMes}</span>
            </div>
            <div className="details-header__meta-item">
              <span className="details-header__meta-label">Total</span>
              <span className="details-header__meta-value">
                {(service.cronograma || []).length}
              </span>
            </div>
          </div>
        </PageHeader.Content>
      </PageHeader>

      <Grid className="app-grid" withRowGap>
        <Column sm={4} md={8} lg={16}>
          <Tile className="details-card schedule-card">
            <div className="schedule-toolbar">
              <div className="details-card__header">
                <Calendar size={20} className="details-card__icon" />
                <h2 className="details-card__title">
                  {MONTHS[cursor.month]} de {cursor.year}
                </h2>
              </div>
              <div className="schedule-toolbar__actions">
                <IconButton
                  label="Mês anterior"
                  kind="ghost"
                  size="sm"
                  onClick={() => mudarMes(-1)}
                >
                  <ChevronLeft />
                </IconButton>
                <Button size="sm" kind="ghost" onClick={irParaHoje}>
                  Hoje
                </Button>
                <IconButton
                  label="Próximo mês"
                  kind="ghost"
                  size="sm"
                  onClick={() => mudarMes(1)}
                >
                  <ChevronRight />
                </IconButton>
              </div>
            </div>

            <div className="schedule-calendar">
              <div className="schedule-weekdays">
                {WEEKDAYS.map((dia) => (
                  <span key={dia}>{dia}</span>
                ))}
              </div>
              <div className="schedule-grid">
                {weeks.map((week, weekIndex) =>
                  week.map((cell, dayIndex) => {
                    if (!cell) {
                      return (
                        <div
                          className="schedule-day schedule-day--empty"
                          key={`${weekIndex}-${dayIndex}`}
                        />
                      );
                    }

                    const eventos = eventosPorData[cell.iso] || [];

                    return (
                      <div
                        className="schedule-day"
                        key={cell.iso}
                        role="button"
                        tabIndex={0}
                        onClick={() => setAddDate(cell.iso)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setAddDate(cell.iso);
                          }
                        }}
                      >
                        <span className="schedule-day__number">
                          {cell.day}
                        </span>
                        <div className="schedule-day__events">
                          {eventos.map((evento) => (
                            <button
                              type="button"
                              className="schedule-event"
                              key={evento.id}
                              onClick={(event) => {
                                event.stopPropagation();
                                setEventoSelecionado(evento);
                              }}
                            >
                              {evento.titulo}
                            </button>
                          ))}
                        </div>
                        <span className="schedule-day__add">
                          <Add size={16} />
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <p className="schedule-hint">
              Clique em um dia para adicionar uma atividade. Sábados e
              domingos não fazem parte do cronograma.
            </p>
          </Tile>
        </Column>
      </Grid>

      <EventModal
        open={Boolean(addDate)}
        date={addDate}
        serviceId={service.id}
        onClose={() => setAddDate('')}
        onCreated={onServiceUpdated}
      />

      <EventDetailsModal
        evento={eventoSelecionado}
        serviceId={service.id}
        onClose={() => setEventoSelecionado(null)}
        onRemoved={onServiceUpdated}
      />
    </>
  );
}
