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
import { ArrowLeft, UserAvatar } from '@carbon/icons-react';
import type { RouteView } from '../../types';

export interface AppShellProps {
  view: RouteView;
  userEmail: string;
  onNavigate: (view: RouteView, serviceId?: string | null) => void;
  children: ReactNode;
}

/**
 * Estrutura comum da aplicação: cabeçalho, navegação e área de conteúdo.
 */
export default function AppShell({
  view,
  userEmail,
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
              href="#/atividades"
              isActive={view === 'activities'}
              isCurrentPage={view === 'activities'}
            >
              Atividades
            </HeaderMenuItem>
            <HeaderMenuItem
              href="#/sites"
              isActive={view === 'sites'}
              isCurrentPage={view === 'sites'}
            >
              Sites e OS
            </HeaderMenuItem>
            <HeaderMenuItem
              href="#/aceitacao"
              isActive={view === 'acceptance'}
              isCurrentPage={view === 'acceptance'}
            >
              Aceitação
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
            {view !== 'services' && (
              <HeaderGlobalAction
                aria-label="Voltar para serviços"
                onClick={() => onNavigate('services')}
              >
                <ArrowLeft />
              </HeaderGlobalAction>
            )}

            <div
              className="app-user"
              title={userEmail || 'Usuário'}
            >
              <UserAvatar size={24} className="app-user__avatar" />
              <span className="app-user__email">{userEmail || '—'}</span>
            </div>
          </HeaderGlobalBar>
        </Header>
      </Theme>

      <Content id="main-content" className="app-content">
        {children}
      </Content>
    </>
  );
}
