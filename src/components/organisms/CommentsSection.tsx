import { useState, type FormEvent } from 'react';
import { Button, TextArea } from '@carbon/react';
import { Add, Chat } from '@carbon/icons-react';
import { api } from '../../api';
import type { Comment, Feedback, Service } from '../../types';
import { getErrorMessage } from '../../utils';
import DetailsCard from '../atoms/DetailsCard';
import FeedbackNotice from '../atoms/FeedbackNotice';
import CommentItem from '../molecules/CommentItem';

export interface CommentsSectionProps {
  service: Service;
  onUpdated: (service: Service) => void;
}

/**
 * Seção de comentários de um serviço.
 */
export default function CommentsSection({
  service,
  onUpdated,
}: CommentsSectionProps) {
  const [texto, setTexto] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const comentarios = (
    Array.isArray(service.comentarios) ? service.comentarios : []
  )
    .slice()
    .sort((a, b) =>
      String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''))
    );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) {
      return;
    }

    const mensagem = texto.trim();

    if (!mensagem) {
      setFeedback({
        kind: 'error',
        title: 'Comentário vazio',
        subtitle: 'Digite um comentário antes de adicionar.',
      });
      return;
    }

    setFeedback(null);

    try {
      setSaving(true);
      const updated = await api.adicionarComentario(service.id, {
        texto: mensagem,
      });

      onUpdated(updated);
      setTexto('');
      setFeedback({
        kind: 'success',
        title: 'Comentário adicionado',
        subtitle: 'O comentário foi registrado no serviço.',
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível adicionar o comentário',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em alguns instantes.'
        ),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (comentario: Comment) => {
    const confirmado = window.confirm('Remover este comentário?');

    if (!confirmado) {
      return;
    }

    setFeedback(null);

    try {
      setBusyId(comentario.id);
      const updated = await api.removerComentario(
        service.id,
        comentario.id
      );

      onUpdated(updated);
      setFeedback({
        kind: 'success',
        title: 'Comentário removido',
        subtitle: 'O comentário foi removido do serviço.',
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        title: 'Não foi possível remover o comentário',
        subtitle: getErrorMessage(
          error,
          'Tente novamente em alguns instantes.'
        ),
      });
    } finally {
      setBusyId('');
    }
  };

  return (
    <DetailsCard title="Comentários" icon={Chat} className="comments-card">
      {feedback && (
        <div className="comments-feedback">
          <FeedbackNotice
            feedback={feedback}
            onClose={() => setFeedback(null)}
          />
        </div>
      )}

      <form className="comments-form" onSubmit={handleSubmit}>
        <TextArea
          id="comentario-texto"
          labelText="Novo comentário"
          placeholder="Escreva um comentário sobre o serviço."
          value={texto}
          onChange={(event) => setTexto(event.target.value)}
          maxCount={1000}
          enableCounter
          rows={3}
          disabled={saving}
        />
        <div className="comments-form__actions">
          <Button
            type="submit"
            kind="primary"
            size="sm"
            renderIcon={Add}
            disabled={saving || !texto.trim()}
          >
            {saving ? 'Adicionando…' : 'Adicionar comentário'}
          </Button>
        </div>
      </form>

      {comentarios.length === 0 ? (
        <p className="comments-empty">
          Nenhum comentário registrado para este serviço.
        </p>
      ) : (
        <ul className="comments-list">
          {comentarios.map((comentario) => (
            <CommentItem
              key={comentario.id}
              comment={comentario}
              busy={Boolean(busyId)}
              onRemove={handleRemove}
            />
          ))}
        </ul>
      )}
    </DetailsCard>
  );
}
