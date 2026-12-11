import { useCallback, useEffect, useState } from 'react';
import { api, isAppsScript } from './api';
import { DEFAULT_CONFIG } from './constants';
import { sortServices, withUpdatedService } from './domain/catalog';
import type {
  AppConfig,
  AppRoute,
  Feedback,
  RouteView,
  Service,
  ServicePayload,
} from './types';
import { getErrorMessage } from './utils';
import AppShell from './components/templates/AppShell';
import ServicesPage from './pages/ServicesPage';
import AcceptancePage from './pages/AcceptancePage';
import ActivitiesPage from './pages/ActivitiesPage';
import SitesPage from './pages/SitesPage';
import ServiceDetailsPage from './pages/ServiceDetailsPage';
import ConfigurationPage from './pages/ConfigurationPage';
import ServiceFormModal from './components/organisms/ServiceFormModal';
import DeleteServiceModal from './components/organisms/DeleteServiceModal';

function getRouteFromHash(): AppRoute {
  if (typeof window === 'undefined') {
    return { view: 'services', serviceId: null };
  }

  const hash = window.location.hash.replace(/^#\/?/, '');

  if (hash === 'configuracoes') {
    return { view: 'config', serviceId: null };
  }

  if (hash === 'atividades') {
    return { view: 'activities', serviceId: null };
  }

  if (hash === 'sites') {
    return { view: 'sites', serviceId: null };
  }

  if (hash === 'aceitacao') {
    return { view: 'acceptance', serviceId: null };
  }

  if (hash.startsWith('servicos/')) {
    const rest = hash.slice('servicos/'.length);
    const [encodedId] = rest.split('/');
    const serviceId = decodeURIComponent(encodedId || '');

    return { view: 'details', serviceId };
  }

  return { view: 'services', serviceId: null };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(getRouteFromHash);
  const view = route.view;
  const [services, setServices] = useState<Service[]>([]);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [userEmail, setUserEmail] = useState('');

  useEffect(() => {
    api
      .obterUsuario()
      .then((usuario) => setUserEmail(usuario.email || ''))
      .catch(() => setUserEmail(''));
  }, []);

  const [notice, setNotice] = useState<Feedback | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [detailService, setDetailService] = useState<Service | null>(null);
  const [detailLoadedId, setDetailLoadedId] = useState<string | null>(null);

  const refresh = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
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
          getErrorMessage(
            error,
            'Não foi possível carregar os serviços.'
          )
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(getRouteFromHash());
      window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (view !== 'details' || !route.serviceId) {
      setDetailService(null);
      setDetailLoadedId(null);
      return undefined;
    }

    const serviceId = route.serviceId;
    let active = true;

    setDetailLoadedId(null);

    api
      .obter(serviceId)
      .then((service) => {
        if (active) {
          setDetailService(service);
          setDetailLoadedId(serviceId);
        }
      })
      .catch(() => {
        if (active) {
          setDetailService(null);
          setDetailLoadedId(serviceId);
        }
      });

    return () => {
      active = false;
    };
  }, [view, route.serviceId]);

  const detailLoading =
    view === 'details' &&
    Boolean(route.serviceId) &&
    detailLoadedId !== route.serviceId;

  const navigate = useCallback(
    (nextView: RouteView, serviceId: string | null = null) => {
      const hash =
        nextView === 'config'
          ? '#/configuracoes'
          : nextView === 'activities'
            ? '#/atividades'
            : nextView === 'sites'
              ? '#/sites'
              : nextView === 'acceptance'
                ? '#/aceitacao'
                : nextView === 'details'
            ? `#/servicos/${encodeURIComponent(serviceId || '')}`
            : '#/servicos';

      if (window.location.hash !== hash) {
        window.location.hash = hash;
      } else {
        setRoute({ view: nextView, serviceId });
      }

      window.scrollTo(0, 0);
    },
    []
  );

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timeout = window.setTimeout(() => setNotice(null), 8000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const handleSaveConfig = useCallback(
    async (nextConfig: AppConfig): Promise<AppConfig> => {
      const saved = await api.salvarConfiguracoes(nextConfig);
      setConfig(saved);
      return saved;
    },
    []
  );

  const openCreate = useCallback(() => {
    setEditingService(null);
    setFormError('');
    setFormOpen(true);
  }, []);

  const openEdit = (service: Service) => {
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

  const handleSave = async (payload: ServicePayload) => {
    setSaving(true);
    setFormError('');

    try {
      if (editingService) {
        const updated = await api.atualizar(editingService.id, payload);
        setServices((current) => withUpdatedService(current, updated));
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
        getErrorMessage(error, 'Não foi possível salvar o serviço.')
      );
    } finally {
      setSaving(false);
    }
  };

  const openDelete = (service: Service) => {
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
        getErrorMessage(error, 'Não foi possível excluir o serviço.')
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleServiceUpdated = useCallback((updated: Service) => {
    if (!updated || !updated.id) {
      return;
    }

    setServices((current) =>
      current.map((service) =>
        service.id === updated.id ? updated : service
      )
    );
    setDetailService((current) =>
      current && current.id === updated.id ? updated : current
    );
  }, []);

  return (
    <>
      <AppShell view={view} userEmail={userEmail} onNavigate={navigate}>
        {view === 'services' ? (
          <ServicesPage
            services={services}
            loading={loading}
            config={config}
            loadError={loadError}
            notice={notice}
            isAppsScript={isAppsScript}
            onRefresh={() => {
              void refresh();
            }}
            onNoticeClose={() => setNotice(null)}
            onLoadErrorClose={() => setLoadError('')}
            onCreate={openCreate}
            onEdit={openEdit}
            onDelete={openDelete}
            onUpdated={handleServiceUpdated}
          />
        ) : view === 'details' ? (
          <ServiceDetailsPage
            service={detailService}
            loading={loading || detailLoading}
            config={config}
            onEdit={openEdit}
            onDelete={openDelete}
            onServiceUpdated={handleServiceUpdated}
          />
        ) : view === 'activities' ? (
          <ActivitiesPage config={config} />
        ) : view === 'sites' ? (
          <SitesPage services={services} loading={loading} />
        ) : view === 'acceptance' ? (
          <AcceptancePage config={config} />
        ) : (
          <ConfigurationPage
            config={config}
            services={services}
            isAppsScript={isAppsScript}
            onSave={handleSaveConfig}
            onBack={() => navigate('services')}
          />
        )}
      </AppShell>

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
