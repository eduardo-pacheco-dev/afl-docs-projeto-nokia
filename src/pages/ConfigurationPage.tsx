import { Button, Column, Grid, InlineNotification, PageHeader } from '@carbon/react';
import type { AppConfig, Service } from '../types';
import ConfigurationEditor from '../components/organisms/ConfigurationEditor';

export interface ConfigurationPageProps {
  config: AppConfig;
  services: Service[];
  isAppsScript: boolean;
  onSave: (config: AppConfig) => Promise<AppConfig>;
  onBack: () => void;
}

/**
 * Página de configuração das opções utilizadas pelo catálogo.
 */
export default function ConfigurationPage({
  config,
  services,
  isAppsScript,
  onSave,
  onBack,
}: ConfigurationPageProps) {
  return (
    <>
      <PageHeader>
        <PageHeader.Content
          title="Configurações"
          pageActions={
            <Button
              className="page-header-action"
              kind="secondary"
              onClick={onBack}
            >
              Voltar para serviços
            </Button>
          }
        >
          <PageHeader.ContentText subtitle="Gerencie categorias, status, criticidades, projetos, responsáveis e as tarefas do checklist com seus SLAs usados no catálogo." />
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

        <ConfigurationEditor
          config={config}
          services={services}
          onSave={onSave}
        />
      </Grid>
    </>
  );
}
