import { useState } from 'react';
import { Button, Column, Grid, InlineNotification, PageHeader } from '@carbon/react';
import { Add, Download, Upload } from '@carbon/icons-react';
import { api } from '../api';
import type { AppConfig, Feedback, Service } from '../types';
import FeedbackNotice from '../components/atoms/FeedbackNotice';
import BulkImportModal from '../components/organisms/BulkImportModal';
import ServicesTable from '../components/organisms/ServicesTable';
import { getErrorMessage } from '../utils';
import { exportServices } from '../utils/excel';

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
  onUpdated: (service: Service) => void;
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
  onUpdated,
}: ServicesPageProps) {
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const handleExport = async () => {
    if (exporting) {
      return;
    }

    setExporting(true);
    setExportError('');

    try {
      const completos = await api.exportar();

      exportServices(completos, config.checklist);
    } catch (error) {
      setExportError(
        getErrorMessage(error, 'Não foi possível exportar os dados.')
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader>
        <PageHeader.Content
          title="Serviços"
          pageActions={
            <div className="page-header-actions">
              <Button
                kind="ghost"
                renderIcon={Download}
                disabled={services.length === 0 || exporting}
                onClick={() => {
                  void handleExport();
                }}
              >
                {exporting ? 'Exportando…' : 'Exportar Excel'}
              </Button>
              <Button
                kind="secondary"
                renderIcon={Upload}
                onClick={() => setImportOpen(true)}
              >
                Importar planilha
              </Button>
              <Button renderIcon={Add} onClick={onCreate}>
                Novo serviço
              </Button>
            </div>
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

          {exportError && (
            <div className="app-notice">
              <InlineNotification
                kind="error"
                lowContrast
                title="Não foi possível exportar"
                subtitle={exportError}
                onCloseButtonClick={() => setExportError('')}
              />
            </div>
          )}

          {(!loadError || services.length > 0) && (
            <ServicesTable
              services={services}
              loading={loading}
              onEdit={onEdit}
              onDelete={onDelete}
              onUpdated={onUpdated}
              onCreate={onCreate}
              statusOptions={config.status}
              checklist={config.checklist}
            />
          )}
        </Column>
      </Grid>

      <BulkImportModal
        open={importOpen}
        checklist={config.checklist}
        onClose={() => setImportOpen(false)}
        onImported={onRefresh}
      />
    </>
  );
}
