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
  Theme,
} from '@carbon/react';
import { ArrowLeft, Renew, Settings } from '@carbon/icons-react';
import type { RouteView } from '../../types';

export interface AppShellProps {
  view: RouteView;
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
  loading,
  onRefresh,
  onNavigate,
  children,
}: AppShellProps) {
  return (
    <>
      <Theme theme="g100">
        <Header aria-label="Gestão de Serviços">
          <SkipToContent />
          <HeaderName href="#/servicos" prefix="">
            Gestão de Serviços
          </HeaderName>
          <HeaderNavigation aria-label="Navegação principal">
            <HeaderMenuItem
              href="#/servicos"
              isActive={view === 'services' || view === 'details'}
              isCurrentPage={view === 'services' || view === 'details'}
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
                aria-label="Voltar para serviços"
                onClick={() => onNavigate('services')}
              >
                <ArrowLeft />
              </HeaderGlobalAction>
            )}
          </HeaderGlobalBar>
        </Header>
      </Theme>

      <Content id="main-content" className="app-content">
        {children}
      </Content>
    </>
  );
}
