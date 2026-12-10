import { Button, IconButton, Tag } from '@carbon/react';
import { TrashCan } from '@carbon/icons-react';
import type { Rejection } from '../../types';
import { formatDateOnly, formatDateTime } from '../../utils';
import { rejectionStatusInfo } from '../../domain/rejection';

export interface RejectionItemProps {
  rejection: Rejection;
  today: string;
  busy: boolean;
  onResolve: (rejection: Rejection) => void;
  onRemove: (rejection: Rejection) => void;
}

/**
 * Item da lista de rejeições de um serviço.
 */
export default function RejectionItem({
  rejection,
  today,
  busy,
  onResolve,
  onRemove,
}: RejectionItemProps) {
  const status = rejectionStatusInfo(rejection, today);

  return (
    <li className="rejection-item">
      <div className="rejection-item__main">
        <div className="rejection-item__top">
          <Tag type={status.type} size="sm">
            {status.label}
          </Tag>
          {rejection.retornoCampo && (
            <Tag type="blue" size="sm">
              Retorno a campo
            </Tag>
          )}
          <span className="rejection-item__deadline">
            Prazo: {formatDateOnly(rejection.prazo)}
          </span>
        </div>
        <p className="rejection-item__reason">{rejection.motivo}</p>
        {rejection.status === 'Resolvida' && rejection.resolvidoEm && (
          <span className="rejection-item__meta">
            Resolvida em {formatDateTime(rejection.resolvidoEm)}
          </span>
        )}
      </div>
      <div className="rejection-item__actions">
        {rejection.status !== 'Resolvida' && (
          <Button
            size="sm"
            kind="ghost"
            disabled={busy}
            onClick={() => onResolve(rejection)}
          >
            Resolver
          </Button>
        )}
        <IconButton
          label={`Remover rejeição: ${rejection.motivo}`}
          kind="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onRemove(rejection)}
        >
          <TrashCan />
        </IconButton>
      </div>
    </li>
  );
}
