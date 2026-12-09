import { useState } from 'react';
import {
  Button,
  IconButton,
  InlineNotification,
  TextArea,
  Tile,
} from '@carbon/react';
import { Add, Chat, TrashCan } from '@carbon/icons-react';
import { api } from '../api.js';
import { formatDateTime } from '../utils.js';

/**
 * Seção de comentários de um serviço.
 */
export default function CommentsSection({ service, onUpdated }) {
  const [texto, setTexto] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState(null);
  const comentarios = (
    Array.isArray(service.comentarios) ? service.comentarios : []
  )
    .slice()
    .sort((a, b) =>
      String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''))
    );

  const handleSubmit = async (event) => {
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
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (comentario) => {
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
        subtitle:
          error && error.message
            ? error.message
            : 'Tente novamente em alguns instantes.',
      });
    } finally {
      setBusyId('');
    }
  };

  return (
    <Tile className="details-card comments-card">
      <div className="details-card__header">
        <Chat size={20} className="details-card__icon" />
        <h2 className="details-card__title">Comentários</h2>
      </div>

      {feedback && (
        <div className="comments-feedback">
          <InlineNotification
            kind={feedback.kind}
            lowContrast
            title={feedback.title}
            subtitle={feedback.subtitle}
            onCloseButtonClick={() => setFeedback(null)}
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
            <li className="comment-item" key={comentario.id}>
              <div className="comment-item__body">
                <div className="comment-item__header">
                  <span className="comment-item__author">
                    {comentario.autorEmail || 'Autor não identificado'}
                  </span>
                  <span className="comment-item__meta">
                    {formatDateTime(comentario.criadoEm)}
                  </span>
                </div>
                <p className="comment-item__text">{comentario.texto}</p>
              </div>
              <IconButton
                label="Remover comentário"
                kind="ghost"
                size="sm"
                disabled={Boolean(busyId)}
                onClick={() => handleRemove(comentario)}
              >
                <TrashCan />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </Tile>
  );
}
