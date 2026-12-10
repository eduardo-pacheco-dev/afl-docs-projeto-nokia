import { ProgressBar } from '@carbon/react';
import type { UploadProgressState } from '../../hooks/useUploadProgress';

export interface AttachmentUploadProgressProps {
  upload: UploadProgressState;
}

const LABELS: Record<UploadProgressState['phase'], string> = {
  reading: 'Lendo arquivo',
  sending: 'Enviando anexo',
  done: 'Anexo enviado',
};

/**
 * Barra de progresso exibida enquanto um anexo é lido e enviado.
 */
export default function AttachmentUploadProgress({
  upload,
}: AttachmentUploadProgressProps) {
  return (
    <ProgressBar
      className="attachment-upload"
      label={`${LABELS[upload.phase]}…`}
      helperText={`${upload.fileName} · ${upload.progress}%`}
      status={upload.phase === 'done' ? 'finished' : 'active'}
      value={upload.phase === 'done' ? undefined : upload.progress}
      size="small"
    />
  );
}
