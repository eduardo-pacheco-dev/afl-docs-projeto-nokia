import type { ReactNode } from 'react';
import {
  Content,
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenuItem,
  HeaderName,
  HeaderNavigation,
  SkipToContent,
} from '@carbon/react';
import { ArrowLeft, Renew, Settings } from '@carbon/icons-react';
import type { RouteView } from '../../types';

export interface AppShellProps {
  view: RouteView;
  serviceId: string | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigate: (view: RouteView, serviceId?: string | null) => void;
  children: ReactNode;
}

/**
 * Estrutura comum da aplicação: cabeçalho, navegação e área de conteúdo.
 */
export default function AppShell({
  view,
  serviceId,
  loading,
  onRefresh,
  onNavigate,
  children,
}: AppShellProps) {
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
                onClick={loading ? undefined : onRefresh}
                aria-disabled={loading}
              >
                <Renew />
              </HeaderGlobalAction>
              <HeaderGlobalAction
                aria-label="Abrir configurações"
                onClick={() => onNavigate('config')}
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
                onNavigate(
                  view === 'schedule' ? 'details' : 'services',
                  view === 'schedule' ? serviceId : null
                )
              }
            >
              <ArrowLeft />
            </HeaderGlobalAction>
          )}
        </HeaderGlobalBar>
      </Header>

      <Content id="main-content" className="app-content">
        {children}
      </Content>
    </>
  );
}
