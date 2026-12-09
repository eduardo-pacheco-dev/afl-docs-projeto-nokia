import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Column,
  Content,
  Grid,
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenuItem,
  HeaderName,
  HeaderNavigation,
  InlineNotification,
  PageHeader,
  SkipToContent,
} from '@carbon/react';
import { Add, ArrowLeft, Renew, Settings } from '@carbon/icons-react';
import { api, isAppsScript } from './api.js';
import { DEFAULT_CONFIG } from './constants.js';
import ServicesTable from './components/ServicesTable.jsx';
import ServiceFormModal from './components/ServiceFormModal.jsx';
import DeleteServiceModal from './components/DeleteServiceModal.jsx';
import ConfigurationPage from './components/ConfigurationPage.jsx';
import ServiceDetailsPage from './components/ServiceDetailsPage.jsx';
import ServiceSchedulePage from './components/ServiceSchedulePage.jsx';

const sortServices = (list) =>
  [...list].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

function getRouteFromHash() {
  if (typeof window === 'undefined') {
    return { view: 'services', serviceId: null };
  }

  const hash = window.location.hash.replace(/^#\/?/, '');

  if (hash === 'configuracoes') {
    return { view: 'config', serviceId: null };
  }

  if (hash.startsWith('servicos/')) {
    const rest = hash.slice('servicos/'.length);
    const [encodedId, subview] = rest.split('/');
    const serviceId = decodeURIComponent(encodedId || '');

    if (subview === 'cronograma') {
      return { view: 'schedule', serviceId };
    }

    return {
      view: 'details',
      serviceId,
    };
  }

  return { view: 'services', serviceId: null };
}

export default function App() {
  const [route, setRoute] = useState(getRouteFromHash);
  const view = route.view;
  const [services, setServices] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [notice, setNotice] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const [data, configData] = await Promise.all([
        api.listar(),
        api.obterConfiguracoes().catch(() => DEFAULT_CONFIG),
      ]);
      setServices(data);
      setConfig(configData);
      setLoadError('');
    } catch (error) {
      setLoadError(
        error && error.message
          ? error.message
          : 'Não foi possível carregar os serviços.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(getRouteFromHash());
      window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((nextView, serviceId = null) => {
    const hash =
      nextView === 'config'
        ? '#/configuracoes'
        : nextView === 'schedule'
          ? `#/servicos/${encodeURIComponent(serviceId || '')}/cronograma`
          : nextView === 'details'
            ? `#/servicos/${encodeURIComponent(serviceId || '')}`
            : '#/servicos';

    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      setRoute({ view: nextView, serviceId });
    }

    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timeout = window.setTimeout(() => setNotice(null), 8000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const handleSaveConfig = useCallback(async (nextConfig) => {
    const saved = await api.salvarConfiguracoes(nextConfig);
    setConfig(saved);
    return saved;
  }, []);

  const openCreate = useCallback(() => {
    setEditingService(null);
    setFormError('');
    setFormOpen(true);
  }, []);

  const pageActions = useMemo(
    () => (
      <Button
        className="page-header-action"
        renderIcon={Add}
        onClick={openCreate}
      >
        Novo serviço
      </Button>
    ),
    [openCreate]
  );

  const openEdit = (service) => {
    setEditingService(service);
    setFormError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) {
      return;
    }
    setFormOpen(false);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    setFormError('');

    try {
      if (editingService) {
        const updated = await api.atualizar(editingService.id, payload);
        setServices((current) =>
          sortServices(
            current.map((service) =>
              service.id === updated.id ? updated : service
            )
          )
        );
        setNotice({
          kind: 'success',
          title: 'Serviço atualizado',
          subtitle: `“${payload.nome}” foi atualizado no catálogo.`,
        });
      } else {
        const created = await api.criar(payload);
        setServices((current) => sortServices([...current, created]));
        setNotice({
          kind: 'success',
          title: 'Serviço criado',
          subtitle: `“${payload.nome}” foi adicionado ao catálogo.`,
        });
      }

      setFormOpen(false);
      setEditingService(null);
    } catch (error) {
      setFormError(
        error && error.message
          ? error.message
          : 'Não foi possível salvar o serviço.'
      );
    } finally {
      setSaving(false);
    }
  };

  const openDelete = (service) => {
    setDeleteTarget(service);
    setDeleteError('');
  };

  const closeDelete = () => {
    if (deleting) {
      return;
    }
    setDeleteTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    const target = deleteTarget;
    setDeleting(true);
    setDeleteError('');

    try {
      await api.excluir(target.id);
      setServices((current) =>
        current.filter((service) => service.id !== target.id)
      );
      setDeleteTarget(null);
      setNotice({
        kind: 'success',
        title: 'Serviço excluído',
        subtitle: `“${target.nome}” foi removido do catálogo.`,
      });

      if (view === 'details' && route.serviceId === target.id) {
        navigate('services');
      }
    } catch (error) {
      setDeleteError(
        error && error.message
          ? error.message
          : 'Não foi possível excluir o serviço.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleServiceUpdated = useCallback((updated) => {
    if (!updated || !updated.id) {
      return;
    }

    setServices((current) =>
      current.map((service) =>
        service.id === updated.id ? updated : service
      )
    );
  }, []);

  const selectedService =
    view === 'details' || view === 'schedule'
      ? services.find((service) => service.id === route.serviceId) || null
      : null;

  return (
    <>
      <Header aria-label="Gestão de Serviços">
        <SkipToContent />
        <HeaderName href="#/servicos" prefix="">
          Gestão de Serviços
        </HeaderName>
        <HeaderNavigation aria-label="Navegação principal">
          <HeaderMenuItem
            href="#/servicos"
            isActive={
              view === 'services' || view === 'details' || view === 'schedule'
            }
            isCurrentPage={
              view === 'services' || view === 'details' || view === 'schedule'
            }
          >
            Serviços
          </HeaderMenuItem>
          <HeaderMenuItem
            href="#/configuracoes"
            isActive={view === 'config'}
            isCurrentPage={view === 'config'}
          >
            Configurações
          </HeaderMenuItem>
        </HeaderNavigation>
        <HeaderGlobalBar>
          {view === 'services' ? (
            <>
              <HeaderGlobalAction
                aria-label="Atualizar serviços"
                onClick={() => refresh()}
                disabled={loading}
              >
                <Renew />
              </HeaderGlobalAction>
              <HeaderGlobalAction
                aria-label="Abrir configurações"
                onClick={() => navigate('config')}
              >
                <Settings />
              </HeaderGlobalAction>
            </>
          ) : (
            <HeaderGlobalAction
              aria-label={
                view === 'schedule'
                  ? 'Voltar para detalhes'
                  : 'Voltar para serviços'
              }
              onClick={() =>
                navigate(
                  view === 'schedule' ? 'details' : 'services',
                  view === 'schedule' ? route.serviceId : null
                )
              }
            >
              <ArrowLeft />
            </HeaderGlobalAction>
          )}
        </HeaderGlobalBar>
      </Header>

      <Content id="main-content" className="app-content">
        {view === 'services' ? (
          <>
            <PageHeader>
              <PageHeader.Content title="Serviços" pageActions={pageActions}>
                <PageHeader.ContentText subtitle="Cadastre, consulte e mantenha o catálogo de serviços da organização." />
              </PageHeader.Content>
            </PageHeader>

            <Grid className="app-grid">
              <Column sm={4} md={8} lg={16}>
                {!isAppsScript && (
                  <div className="app-notice">
                    <InlineNotification
                      kind="info"
                      lowContrast
                      title="Modo de desenvolvimento"
                      subtitle="Os dados são salvos neste navegador. No Apps Script, a persistência é feita no Google Sheets."
                      hideCloseButton
                    />
                  </div>
                )}

                {notice && (
                  <div className="app-notice">
                    <InlineNotification
                      kind={notice.kind}
                      lowContrast
                      title={notice.title}
                      subtitle={notice.subtitle}
                      onCloseButtonClick={() => setNotice(null)}
                    />
                  </div>
                )}

                {loadError && (
                  <div className="app-notice">
                    <InlineNotification
                      kind="error"
                      lowContrast
                      title="Não foi possível carregar os serviços"
                      subtitle={loadError}
                      onCloseButtonClick={() => setLoadError('')}
                    />
                    <Button
                      className="retry-button"
                      kind="tertiary"
                      size="sm"
                      onClick={() => refresh()}
                    >
                      Tentar novamente
                    </Button>
                  </div>
                )}

                {(!loadError || services.length > 0) && (
                  <ServicesTable
                    services={services}
                    loading={loading}
                    onEdit={openEdit}
                    onDelete={openDelete}
                    onCreate={openCreate}
                    statusOptions={config.status}
                  />
                )}
              </Column>
            </Grid>
          </>
        ) : view === 'details' ? (
          <ServiceDetailsPage
            service={selectedService}
            loading={loading}
            onEdit={openEdit}
            onDelete={openDelete}
            onServiceUpdated={handleServiceUpdated}
            onSchedule={(service) => navigate('schedule', service.id)}
          />
        ) : view === 'schedule' ? (
          <ServiceSchedulePage
            service={selectedService}
            loading={loading}
            onBack={() => navigate('details', route.serviceId)}
            onServiceUpdated={handleServiceUpdated}
          />
        ) : (
          <>
            <PageHeader>
              <PageHeader.Content
                title="Configurações"
                pageActions={
                  <Button
                    className="page-header-action"
                    kind="secondary"
                    onClick={() => navigate('services')}
                  >
                    Voltar para serviços
                  </Button>
                }
              >
                <PageHeader.ContentText subtitle="Gerencie categorias, status, criticidades, projetos, responsáveis e as tarefas do checklist usados no catálogo." />
              </PageHeader.Content>
            </PageHeader>

            <Grid className="app-grid">
              {!isAppsScript && (
                <Column sm={4} md={8} lg={16}>
                  <div className="app-notice">
                    <InlineNotification
                      kind="info"
                      lowContrast
                      title="Modo de desenvolvimento"
                      subtitle="As configurações são salvas neste navegador. No Apps Script, a persistência é feita no Google Sheets."
                      hideCloseButton
                    />
                  </div>
                </Column>
              )}

              <ConfigurationPage
                config={config}
                services={services}
                onSave={handleSaveConfig}
              />
            </Grid>
          </>
        )}
      </Content>

      <ServiceFormModal
        open={formOpen}
        service={editingService}
        saving={saving}
        error={formError}
        onClose={closeForm}
        onSubmit={handleSave}
        config={config}
      />

      <DeleteServiceModal
        open={Boolean(deleteTarget)}
        service={deleteTarget}
        deleting={deleting}
        error={deleteError}
        onClose={closeDelete}
        onConfirm={handleDelete}
      />
    </>
  );
}
