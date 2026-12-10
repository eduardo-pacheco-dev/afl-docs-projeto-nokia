import { Button, Column, Grid, InlineNotification, PageHeader } from '@carbon/react';
import { Add } from '@carbon/icons-react';
import type { AppConfig, Feedback, Service } from '../types';
import FeedbackNotice from '../components/atoms/FeedbackNotice';
import ServicesTable from '../components/organisms/ServicesTable';

export interface ServicesPageProps {
  services: Service[];
  loading: boolean;
  config: AppConfig;
  loadError: string;
  notice: Feedback | null;
  isAppsScript: boolean;
  onRefresh: () => void;
  onNoticeClose: () => void;
  onLoadErrorClose: () => void;
  onCreate: () => void;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
}

/**
 * Página inicial com o catálogo de serviços.
 */
export default function ServicesPage({
  services,
  loading,
  config,
  loadError,
  notice,
  isAppsScript,
  onRefresh,
  onNoticeClose,
  onLoadErrorClose,
  onCreate,
  onEdit,
  onDelete,
}: ServicesPageProps) {
  return (
    <>
      <PageHeader>
        <PageHeader.Content
          title="Serviços"
          pageActions={
            <Button
              className="page-header-action"
              renderIcon={Add}
              onClick={onCreate}
            >
              Novo serviço
            </Button>
          }
        >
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
              <FeedbackNotice feedback={notice} onClose={onNoticeClose} />
            </div>
          )}

          {loadError && (
            <div className="app-notice">
              <InlineNotification
                kind="error"
                lowContrast
                title="Não foi possível carregar os serviços"
                subtitle={loadError}
                onCloseButtonClick={onLoadErrorClose}
              />
              <Button
                className="retry-button"
                kind="tertiary"
                size="sm"
                onClick={onRefresh}
              >
                Tentar novamente
              </Button>
            </div>
          )}

          {(!loadError || services.length > 0) && (
            <ServicesTable
              services={services}
              loading={loading}
              onEdit={onEdit}
              onDelete={onDelete}
              onCreate={onCreate}
              statusOptions={config.status}
            />
          )}
        </Column>
      </Grid>
    </>
  );
}
