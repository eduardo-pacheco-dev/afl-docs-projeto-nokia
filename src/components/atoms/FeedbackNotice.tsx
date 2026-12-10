import { InlineNotification } from '@carbon/react';
import type { Feedback } from '../../types';

export interface FeedbackNoticeProps {
  feedback: Feedback | null;
  onClose?: () => void;
  hideCloseButton?: boolean;
  className?: string;
}

/**
 * Notificação embutida usada para feedbacks de ações.
 */
export default function FeedbackNotice({
  feedback,
  onClose,
  hideCloseButton = false,
  className,
}: FeedbackNoticeProps) {
  if (!feedback) {
    return null;
  }

  return (
    <InlineNotification
      className={className}
      kind={feedback.kind}
      lowContrast
      title={feedback.title}
      subtitle={feedback.subtitle}
      hideCloseButton={hideCloseButton}
      onCloseButtonClick={onClose}
    />
  );
}
