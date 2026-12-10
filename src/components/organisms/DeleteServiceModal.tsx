import { InlineNotification, Modal } from '@carbon/react';
import type { Service } from '../../types';

export interface DeleteServiceModalProps {
  service: Service | null;
  open: boolean;
  deleting: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Confirmação de exclusão de um serviço.
 */
export default function DeleteServiceModal({
  service,
  open,
  deleting,
  error,
  onClose,
  onConfirm,
}: DeleteServiceModalProps) {
  return (
    <Modal
      open={open}
      danger
      size="sm"
      modalHeading="Excluir serviço?"
      modalLabel="Ação permanente"
      primaryButtonText={deleting ? 'Excluindo…' : 'Excluir'}
      secondaryButtonText="Cancelar"
      primaryButtonDisabled={deleting}
      dangerDescription="Esta ação não pode ser desfeita."
      onRequestClose={onClose}
      onRequestSubmit={onConfirm}
      onSecondarySubmit={onClose}
    >
      {error && (
        <InlineNotification
          className="form-notification"
          kind="error"
          lowContrast
          hideCloseButton
          title="Não foi possível excluir"
          subtitle={error}
        />
      )}

      <p className="delete-description">
        O serviço{' '}
        <strong>{service ? service.nome : 'selecionado'}</strong> será removido
        permanentemente do catálogo.
      </p>
    </Modal>
  );
}
