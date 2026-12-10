import { IconButton } from '@carbon/react';
import { TrashCan } from '@carbon/icons-react';
import type { Comment } from '../../types';
import { formatDateTime } from '../../utils';

export interface CommentItemProps {
  comment: Comment;
  busy: boolean;
  onRemove: (comment: Comment) => void;
}

export default function CommentItem({
  comment,
  busy,
  onRemove,
}: CommentItemProps) {
  return (
    <li className="comment-item">
      <div className="comment-item__body">
        <div className="comment-item__header">
          <span className="comment-item__author">
            {comment.autorEmail || 'Autor não identificado'}
          </span>
          <span className="comment-item__meta">
            {formatDateTime(comment.criadoEm)}
          </span>
        </div>
        <p className="comment-item__text">{comment.texto}</p>
      </div>
      <IconButton
        label="Remover comentário"
        kind="ghost"
        size="sm"
        disabled={busy}
        onClick={() => onRemove(comment)}
      >
        <TrashCan />
      </IconButton>
    </li>
  );
}
