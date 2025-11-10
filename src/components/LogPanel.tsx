import './LogPanel.css';

export type LogLevel = 'info' | 'success' | 'error';

export interface LogEntry {
  id: string;
  level: LogLevel;
  message: string;
  timestamp: string;
}

interface LogPanelProps {
  entries: LogEntry[];
  onClear: () => void;
}

const getLevelBadge = (level: LogLevel): string => {
  switch (level) {
    case 'success':
      return 'Успех';
    case 'error':
      return 'Ошибка';
    default:
      return 'Лог';
  }
};

export const LogPanel = ({ entries, onClear }: LogPanelProps) => {
  return (
    <section className="log-panel">
      <div className="log-panel__header">
        <h3 className="log-panel__title">История событий</h3>
        <button
          type="button"
          className="log-panel__clear"
          onClick={onClear}
          disabled={!entries.length}
        >
          Очистить
        </button>
      </div>
      <div className="log-panel__body">
        {!entries.length ? (
          <div className="log-panel__empty">
            Лог пуст. Запросы и ошибки будут отображаться здесь.
          </div>
        ) : (
          entries.map((entry) => (
            <article
              key={entry.id}
              className={`log-panel__item log-panel__item--${entry.level}`}
            >
              <header className="log-panel__item-header">
                <span className={`log-panel__badge log-panel__badge--${entry.level}`}>
                  {getLevelBadge(entry.level)}
                </span>
                <time className="log-panel__time">
                  {new Date(entry.timestamp).toLocaleTimeString('ru-RU')}
                </time>
              </header>
              <p className="log-panel__message">{entry.message}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
};

export default LogPanel;

