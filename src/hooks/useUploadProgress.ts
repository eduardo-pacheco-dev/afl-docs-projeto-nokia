import { useCallback, useEffect, useRef, useState } from 'react';

export type UploadPhase = 'reading' | 'sending' | 'done';

export interface UploadProgressState {
  fileName: string;
  progress: number;
  phase: UploadPhase;
}

const READ_SHARE = 55;
const SEND_CEILING = 92;
const CLEAR_DELAY = 900;

/**
 * Acompanha o progresso de um upload: leitura do arquivo (percentual real) e
 * envio ao backend (progresso estimado até a confirmação).
 */
export function useUploadProgress() {
  const [upload, setUpload] = useState<UploadProgressState | null>(null);
  const timerRef = useRef<number | null>(null);
  const clearRef = useRef<number | null>(null);

  const stopTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (clearRef.current !== null) {
      window.clearTimeout(clearRef.current);
      clearRef.current = null;
    }
  }, []);

  useEffect(() => stopTimers, [stopTimers]);

  const start = useCallback(
    (fileName: string) => {
      stopTimers();
      setUpload({ fileName, progress: 0, phase: 'reading' });
    },
    [stopTimers]
  );

  const setReadProgress = useCallback((percent: number) => {
    const mapped = Math.min(
      READ_SHARE,
      Math.max(0, Math.round((Math.min(100, percent) / 100) * READ_SHARE))
    );

    setUpload((current) =>
      current && current.phase === 'reading'
        ? { ...current, progress: Math.max(current.progress, mapped) }
        : current
    );
  }, []);

  const beginSend = useCallback(() => {
    stopTimers();
    setUpload((current) =>
      current
        ? {
            ...current,
            phase: 'sending',
            progress: Math.max(current.progress, READ_SHARE),
          }
        : current
    );

    timerRef.current = window.setInterval(() => {
      setUpload((current) => {
        if (!current || current.phase !== 'sending') {
          return current;
        }
        if (current.progress >= SEND_CEILING) {
          return current;
        }

        const step = current.progress < 75 ? 4 : 1;

        return {
          ...current,
          progress: Math.min(SEND_CEILING, current.progress + step),
        };
      });
    }, 450);
  }, [stopTimers]);

  const complete = useCallback(() => {
    stopTimers();
    setUpload((current) =>
      current ? { ...current, phase: 'done', progress: 100 } : current
    );

    clearRef.current = window.setTimeout(() => {
      setUpload(null);
      clearRef.current = null;
    }, CLEAR_DELAY);
  }, [stopTimers]);

  const reset = useCallback(() => {
    stopTimers();
    setUpload(null);
  }, [stopTimers]);

  return {
    upload,
    start,
    setReadProgress,
    beginSend,
    complete,
    reset,
  };
}
