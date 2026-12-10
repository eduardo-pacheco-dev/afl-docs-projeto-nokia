import { useEffect, useMemo, useState } from 'react';
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  Grid,
  InlineNotification,
  PageHeader,
  TextInput,
  Tile,
} from '@carbon/react';
import { ArrowLeft, Task } from '@carbon/icons-react';
import {
  buildMonths,
  buildSchedule,
  initialStartDate,
  serviceStartDate,
  storeStart,
  taskStatus,
} from '../domain/schedule';
import type { Service } from '../types';
import {
  formatDateOnly,
  listBusinessDays,
  nextBusinessDay,
  parseIsoDate,
  toIsoDate,
  todayIso,
} from '../utils';
import MetaItem from '../components/atoms/MetaItem';
import ScreenLoader from '../components/atoms/ScreenLoader';
import GanttChart from '../components/organisms/GanttChart';

export interface ServiceSchedulePageProps {
  service: Service | null;
  loading: boolean;
  onBack: () => void;
}

/**
 * Página de cronograma de um serviço. O gráfico de Gantt é gerado a partir
 * do checklist configurado, com as tarefas em cascata e o SLA de cada uma.
 */
export default function ServiceSchedulePage({
  service,
  loading,
  onBack,
}: ServiceSchedulePageProps) {
  const serviceId = service ? service.id : '';
  const criadoEm = service ? service.criadoEm : '';
  const [startDate, setStartDate] = useState('');
  const hoje = useMemo(() => todayIso(), []);

  useEffect(() => {
    if (!serviceId) {
      return;
    }

    setStartDate(initialStartDate(serviceId));
  }, [serviceId]);

  const checklist = useMemo(
    () => (service && Array.isArray(service.checklist) ? service.checklist : []),
    [service]
  );
  const schedule = useMemo(
    () => buildSchedule(checklist, startDate),
    [checklist, startDate]
  );
  const lastEnd = schedule.length > 0 ? schedule[schedule.length - 1].end : '';
  const days = useMemo(() => {
    if (!schedule.length || !lastEnd) {
      return [];
    }

    const first = parseIsoDate(schedule[0].start);
    const last = parseIsoDate(lastEnd);

    if (!first || !last) {
      return [];
    }

    return listBusinessDays(first, last);
  }, [schedule, lastEnd]);
  const months = useMemo(() => buildMonths(days), [days]);
  const todayIndex = days.findIndex((day) => day.iso === hoje);
  const totalSla = schedule.reduce((total, task) => total + task.slaDias, 0);
  const concluidas = schedule.filter((task) => task.concluido).length;
  const atrasadas = schedule.filter(
    (task) => taskStatus(task, hoje) === 'late'
  ).length;

  const changeStart = (value: string) => {
    const parsed = parseIsoDate(value);

    if (!parsed) {
      setStartDate('');
      if (serviceId) {
        storeStart(serviceId, '');
      }
      return;
    }

    const normalized = toIsoDate(nextBusinessDay(parsed));

    setStartDate(normalized);
    if (serviceId) {
      storeStart(serviceId, normalized);
    }
  };

  if (!service && loading) {
    return (
      <Grid className="app-grid">
        <Column sm={4} md={8} lg={16}>
          <ScreenLoader description="Carregando cronograma..." />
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
            subtitle={`${service.nome} · cronograma em cascata gerado pelo checklist`}
          />
          <div className="details-header__meta">
            <MetaItem label="Atividades" value={schedule.length} />
            <MetaItem
              label="SLA total"
              value={
                schedule.length > 0
                  ? `${totalSla} ${totalSla === 1 ? 'dia útil' : 'dias úteis'}`
                  : '—'
              }
            />
            <MetaItem
              label="Previsão de término"
              value={lastEnd ? formatDateOnly(lastEnd) : '—'}
            />
            <MetaItem
              label="Progresso"
              value={`${concluidas} de ${schedule.length}`}
            />
            <MetaItem label="Atrasadas" value={atrasadas} />
          </div>
        </PageHeader.Content>
      </PageHeader>

      <Grid className="app-grid" withRowGap>
        <Column sm={4} md={8} lg={16}>
          <Tile className="details-card schedule-card">
            <div className="schedule-toolbar">
              <div className="details-card__header">
                <Task size={20} className="details-card__icon" />
                <h2 className="details-card__title">
                  Gráfico de Gantt do checklist
                </h2>
              </div>

              <div className="schedule-controls">
                <TextInput
                  id="cronograma-inicio"
                  type="date"
                  size="sm"
                  labelText="Início do cronograma"
                  value={startDate}
                  onChange={(event) => changeStart(event.target.value)}
                />
                <Button
                  size="sm"
                  kind="ghost"
                  onClick={() => changeStart(hoje)}
                >
                  Hoje
                </Button>
                <Button
                  size="sm"
                  kind="ghost"
                  onClick={() => changeStart(serviceStartDate(criadoEm))}
                >
                  Início do serviço
                </Button>
              </div>
            </div>

            {checklist.length === 0 ? (
              <InlineNotification
                kind="info"
                lowContrast
                title="Checklist vazio"
                subtitle="Configure as tarefas do checklist em Configurações para gerar o cronograma."
              />
            ) : !startDate ? (
              <InlineNotification
                kind="info"
                lowContrast
                title="Informe a data de início"
                subtitle="Escolha uma data para distribuir as tarefas do checklist em cascata."
              />
            ) : (
              <>
                <GanttChart
                  schedule={schedule}
                  days={days}
                  months={months}
                  todayIndex={todayIndex}
                  today={hoje}
                />
                <p className="schedule-hint">
                  As tarefas seguem a ordem do checklist em cascata, usando o
                  SLA de cada tarefa em dias úteis. Sábados e domingos são
                  desconsiderados.
                </p>
              </>
            )}
          </Tile>
        </Column>
      </Grid>
    </>
  );
}
