import { useEffect, useState, type ChangeEvent } from 'react';
import {
  Button,
  FileUploaderButton,
  InlineNotification,
  Modal,
  ProgressBar,
} from '@carbon/react';
import { Download } from '@carbon/icons-react';
import { api } from '../../api';
import {
  buildImportPreview,
  type ImportPreview,
} from '../../domain/import';
import type { ChecklistItemConfig, ImportResult } from '../../types';
import { getErrorMessage } from '../../utils';
import { downloadImportTemplate, readSpreadsheet } from '../../utils/excel';

export interface BulkImportModalProps {
  open: boolean;
  checklist: ChecklistItemConfig[];
  onClose: () => void;
  onImported: () => void;
}

/** Quantidade de linhas enviada por chamada, para atualizar o progresso. */
const IMPORT_BATCH_SIZE = 25;

/**
 * Importação em massa a partir de uma planilha Excel/CSV. Serviços cuja OC já
 * existe são atualizados; os demais são criados.
 */
export default function BulkImportModal({
  open,
  checklist,
  onClose,
  onImported,
}: BulkImportModalProps) {
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [processed, setProcessed] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);

  const reset = () => {
    setFileName('');
    setPreview(null);
    setParsing(false);
    setImporting(false);
    setProcessed(0);
    setError('');
    setResult(null);
  };

  useEffect(() => {
    if (open) {
      reset();
    }
  }, [open]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files && input.files[0];

    if (!file) {
      return;
    }

    setError('');
    setResult(null);
    setPreview(null);
    setParsing(true);

    try {
      const { header, rows } = await readSpreadsheet(file);
      const next = buildImportPreview(header, rows, checklist);

      if (!next.colunas.includes('nome')) {
        throw new Error('A planilha precisa ter uma coluna "Nome".');
      }
      if (next.rows.length === 0) {
        throw new Error('Nenhuma linha com dados foi encontrada.');
      }

      setFileName(file.name);
      setPreview(next);
    } catch (caught) {
      setFileName('');
      setError(getErrorMessage(caught, 'Não foi possível ler a planilha.'));
    } finally {
      setParsing(false);
      input.value = '';
    }
  };

  const handleImport = async () => {
    if (!preview || importing) {
      return;
    }

    setImporting(true);
    setError('');
    setProcessed(0);

    const total = preview.rows.length;
    const acumulado: ImportResult = {
      criados: 0,
      atualizados: 0,
      erros: [],
    };
    let feitos = 0;

    try {
      for (let start = 0; start < total; start += IMPORT_BATCH_SIZE) {
        const lote = preview.rows.slice(start, start + IMPORT_BATCH_SIZE);
        const parcial = await api.importar(lote);

        acumulado.criados += parcial.criados;
        acumulado.atualizados += parcial.atualizados;
        parcial.erros.forEach((item) => {
          acumulado.erros.push({ ...item, linha: item.linha + start });
        });

        feitos += lote.length;
        setProcessed(feitos);
      }

      setResult(acumulado);
      onImported();
    } catch (caught) {
      setError(getErrorMessage(caught, 'Não foi possível importar a planilha.'));
    } finally {
      setImporting(false);
    }
  };

  const erros = result ? result.erros.slice(0, 8) : [];

  return (
    <Modal
      open={open}
      modalHeading="Importar planilha"
      modalLabel="Serviços"
      primaryButtonText={
        result ? 'Fechar' : importing ? 'Importando…' : 'Importar'
      }
      secondaryButtonText={result ? 'Importar outra' : 'Cancelar'}
      onRequestSubmit={() => {
        if (result) {
          onClose();
          return;
        }
        void handleImport();
      }}
      onSecondarySubmit={
        result
          ? reset
          : () => {
              if (!importing) {
                onClose();
              }
            }
      }
      onRequestClose={() => {
        if (!importing) {
          onClose();
        }
      }}
      primaryButtonDisabled={
        result ? false : !preview || parsing || importing
      }
      size="md"
    >
      <div className="bulk-import">
        <p className="bulk-import__text">
          Envie um arquivo Excel (.xlsx/.xls) ou CSV com uma linha de
          cabeçalho. Serviços cuja <strong>OC</strong> já existe são
          <strong> atualizados</strong>; os demais são criados. Linhas sem OC
          sempre criam um novo serviço. Colunas com o nome de uma tarefa do
          checklist atualizam a conclusão dela.
        </p>

        <div className="bulk-import__actions">
          <Button
            kind="ghost"
            size="sm"
            renderIcon={Download}
            onClick={() => downloadImportTemplate(checklist)}
            disabled={importing}
          >
            Baixar modelo
          </Button>

          <FileUploaderButton
            id="importar-servicos-arquivo"
            labelText="Selecionar planilha"
            buttonKind="tertiary"
            size="sm"
            accept={['.xlsx', '.xls', '.csv']}
            disableLabelChanges
            disabled={parsing || importing}
            onChange={handleFile}
          />
        </div>

        {fileName && (
          <p className="bulk-import__file">Arquivo: {fileName}</p>
        )}

        {error && (
          <InlineNotification
            kind="error"
            lowContrast
            hideCloseButton
            title="Não foi possível importar"
            subtitle={error}
          />
        )}

        {preview && !result && (
          <p className="bulk-import__summary">
            {preview.rows.length}{' '}
            {preview.rows.length === 1 ? 'linha pronta' : 'linhas prontas'} para
            importar
            {preview.ignoradas > 0
              ? ` · ${preview.ignoradas} em branco ignorada(s)`
              : ''}
            {preview.tarefas.length > 0
              ? ` · ${preview.tarefas.length} coluna(s) de checklist`
              : ''}
            .
          </p>
        )}

        {preview && importing && (
          <ProgressBar
            label="Importando planilha"
            helperText={`${processed} de ${preview.rows.length} linhas`}
            value={
              preview.rows.length > 0
                ? Math.round((processed / preview.rows.length) * 100)
                : 0
            }
            max={100}
          />
        )}

        {result && (
          <>
            <InlineNotification
              kind={
                result.criados + result.atualizados > 0
                  ? result.erros.length > 0
                    ? 'warning'
                    : 'success'
                  : 'error'
              }
              lowContrast
              hideCloseButton
              title="Importação concluída"
              subtitle={`${result.criados} criado(s) · ${result.atualizados} atualizado(s) · ${result.erros.length} erro(s).`}
            />

            {erros.length > 0 && (
              <ul className="bulk-import__errors">
                {erros.map((item) => (
                  <li key={`${item.linha}-${item.mensagem}`}>
                    Linha {item.linha}: {item.mensagem}
                  </li>
                ))}
                {result.erros.length > erros.length && (
                  <li>
                    … e mais {result.erros.length - erros.length} erro(s).
                  </li>
                )}
              </ul>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
