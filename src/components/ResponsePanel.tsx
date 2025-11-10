import './ResponsePanel.css';

export interface ResponseDetails {
  ok: boolean;
  status: number;
  statusText: string;
  receivedAt: string;
  endpointLabel: string;
  data?: unknown;
  filename?: string;
  contentType?: string;
}

interface ResponsePanelProps {
  response?: ResponseDetails;
  hasBinary?: boolean;
  onDownload?: () => void;
}

const formatJson = (data: unknown): string => {
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
};

export const ResponsePanel = ({
  response,
  hasBinary = false,
  onDownload
}: ResponsePanelProps) => {
  if (!response) {
    return (
      <section className="response-panel">
        <h3 className="response-panel__title">Ответ сервера</h3>
        <p className="response-panel__placeholder">
          После отправки запроса результат появится здесь.
        </p>
      </section>
    );
  }

  return (
    <section
      className={`response-panel response-panel--${response.ok ? 'ok' : 'error'}`}
    >
      <header className="response-panel__header">
        <div>
          <h3 className="response-panel__title">Ответ сервера</h3>
          <p className="response-panel__meta">
            {response.endpointLabel} · {new Date(response.receivedAt).toLocaleTimeString()}
            {response.contentType ? ` · ${response.contentType}` : ''}
          </p>
        </div>
        <div className="response-panel__status">
          {response.status} {response.statusText}
        </div>
      </header>

      {response.data !== undefined ? (
        <pre className="response-panel__json">
          {formatJson(response.data) || 'Пустой ответ'}
        </pre>
      ) : null}

      {hasBinary ? (
        <div className="response-panel__actions">
          <button
            type="button"
            className="response-panel__download"
            onClick={onDownload}
            disabled={!onDownload}
          >
            Скачать файл{response.filename ? ` (${response.filename})` : ''}
          </button>
        </div>
      ) : null}
    </section>
  );
};

export default ResponsePanel;

