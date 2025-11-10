import { useCallback, useEffect, useMemo, useState } from 'react';
import StepIndicator from './components/StepIndicator';
import SelectionCard from './components/SelectionCard';
import FormField from './components/FormField';
import LogPanel, { LogEntry, LogLevel } from './components/LogPanel';
import ResponsePanel, { ResponseDetails } from './components/ResponsePanel';
import { SERVICES } from './config/services';
import {
  buildInitialFormState,
  buildJsonPayload,
  buildMultipartPayload,
  FormState,
  shouldShowField
} from './utils/form';
import { executeRequest } from './api/httpClient';
import { triggerDownload } from './utils/download';
import { EndpointDefinition, FieldDefinition, ServiceDefinition } from './types';
import './App.css';

const steps = [
  'Выбор сервиса',
  'Выбор эндпоинта',
  'Настройка параметров',
  'Итоги и запуск'
];

const getEnvValue = (key: string): string =>
  import.meta.env[key] ?? import.meta.env[`VITE_${key}`] ?? '';

const getExtensionFromContentType = (contentType?: string): string => {
  if (!contentType) {
    return 'bin';
  }

  const lower = contentType.toLowerCase();

  if (lower.includes('mp4')) {
    return 'mp4';
  }
  if (lower.includes('webm')) {
    return 'webm';
  }
  if (lower.includes('mkv')) {
    return 'mkv';
  }
  if (lower.includes('zip')) {
    return 'zip';
  }
  if (lower.includes('json')) {
    return 'json';
  }

  const parts = lower.split('/').pop()?.split(';')[0];
  return parts && parts.trim().length ? parts.trim() : 'bin';
};

const makeLogEntry = (level: LogLevel, message: string): LogEntry => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  level,
  message,
  timestamp: new Date().toISOString()
});

const validateFields = (
  fields: FieldDefinition[] | undefined,
  state: FormState
): string[] => {
  if (!fields) {
    return [];
  }

  const errors: string[] = [];

  const visit = (field: FieldDefinition, path: string[]) => {
    if (!shouldShowField(field, state)) {
      return;
    }

    const keyPath = [...path, field.id];
    const value = keyPath.reduce<unknown>((acc, key) => {
      if (acc && typeof acc === 'object' && key in (acc as Record<string, unknown>)) {
        return (acc as Record<string, unknown>)[key];
      }
      return undefined;
    }, state);

    switch (field.type) {
      case 'group':
        if (value && typeof value === 'object') {
          (field.fields ?? []).forEach((child) => visit(child, [...path, field.id]));
        }
        break;
      case 'file':
        if (field.required && !(value instanceof File)) {
          errors.push(`Поле "${field.label}" обязательно для загрузки файла.`);
        }
        break;
      case 'boolean':
        if (field.required && typeof value !== 'boolean') {
          errors.push(`Поле "${field.label}" обязательно для заполнения.`);
        }
        break;
      case 'number': {
        const str =
          typeof value === 'number'
            ? String(value)
            : typeof value === 'string'
            ? value
            : '';
        if (field.required && !str.trim()) {
          errors.push(`Поле "${field.label}" обязательно для заполнения.`);
        }
        if (str.trim()) {
          const numeric = Number(str);
          if (!Number.isFinite(numeric)) {
            errors.push(`Поле "${field.label}" должно быть числом.`);
          }
        }
        break;
      }
      case 'string':
      case 'textarea': {
        const str = typeof value === 'string' ? value : '';
        if (field.required && !str.trim()) {
          errors.push(`Поле "${field.label}" обязательно для заполнения.`);
        }
        break;
      }
      default:
        break;
    }
  };

  fields.forEach((field) => visit(field, []));

  return errors;
};

const summarizeRequest = (
  service: ServiceDefinition,
  endpoint: EndpointDefinition,
  baseUrl: string
): string =>
  `${service.name}: ${endpoint.method} ${new URL(endpoint.path, baseUrl).toString()}`;

const App = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedEndpointId, setSelectedEndpointId] = useState<string | null>(null);
  const [formState, setFormState] = useState<FormState>({});
  const [bearerToken, setBearerToken] = useState('');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [response, setResponse] = useState<ResponseDetails>();
  const [binaryPayload, setBinaryPayload] = useState<{
    blob: Blob;
    filename?: string;
    contentType?: string;
  }>();

  const selectedService = useMemo(
    () => SERVICES.find((service) => service.id === selectedServiceId) ?? null,
    [selectedServiceId]
  );

  const selectedEndpoint = useMemo(() => {
    if (!selectedService) {
      return null;
    }
    return (
      selectedService.endpoints.find((endpoint) => endpoint.id === selectedEndpointId) ??
      null
    );
  }, [selectedService, selectedEndpointId]);

  useEffect(() => {
    if (!selectedEndpoint) {
      setFormState({});
      return;
    }
    const defaults = buildInitialFormState(selectedEndpoint.fields);
    setFormState(defaults);
  }, [selectedEndpoint]);

  const appendLog = useCallback((level: LogLevel, message: string) => {
    setLogs((prev) => {
      const next = [...prev, makeLogEntry(level, message)];
      if (next.length > 100) {
        next.shift();
      }
      return next;
    });
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const handleServiceSelect = (service: ServiceDefinition) => {
    setSelectedServiceId(service.id);
    setSelectedEndpointId(null);
    setActiveStep(1);
    appendLog('info', `Выбран сервис "${service.name}".`);
  };

  const handleEndpointSelect = (endpoint: EndpointDefinition) => {
    setSelectedEndpointId(endpoint.id);
    setActiveStep(2);
    appendLog('info', `Выбран эндпоинт "${endpoint.name}".`);
  };

  const updateFormValue = useCallback((path: string[], value: unknown) => {
    setFormState((prev) => {
      const next = structuredClone(prev);
      let cursor: Record<string, unknown> = next;
      path.forEach((segment, index) => {
        if (index === path.length - 1) {
          cursor[segment] = value;
        } else {
          if (!cursor[segment] || typeof cursor[segment] !== 'object') {
            cursor[segment] = {};
          }
          cursor = cursor[segment] as Record<string, unknown>;
        }
      });
      return next;
    });
  }, []);

  const handleBack = () => {
    setActiveStep((prev) => Math.max(0, prev - 1));
  };

  const ensureValidationBeforeReview = (): boolean => {
    if (!selectedEndpoint) {
      appendLog('error', 'Эндпоинт не выбран.');
      return false;
    }
    const errors = validateFields(selectedEndpoint.fields, formState);
    if (!bearerToken.trim()) {
      errors.push('Необходимо указать Bearer токен.');
    }
    if (errors.length) {
      errors.forEach((message) => appendLog('error', message));
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (activeStep === 0 && !selectedService) {
      appendLog('error', 'Выберите сервис, прежде чем продолжить.');
      return;
    }
    if (activeStep === 1 && !selectedEndpoint) {
      appendLog('error', 'Выберите эндпоинт, прежде чем продолжить.');
      return;
    }
    if (activeStep === 2 && !ensureValidationBeforeReview()) {
      return;
    }
    setActiveStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const handleSubmit = async () => {
    if (!selectedService || !selectedEndpoint) {
      appendLog('error', 'Сначала выберите сервис и эндпоинт.');
      return;
    }
    if (!ensureValidationBeforeReview()) {
      return;
    }

    const baseUrl = getEnvValue(selectedService.baseUrlEnvKey);
    if (!baseUrl) {
      appendLog(
        'error',
        `Переменная окружения ${selectedService.baseUrlEnvKey} не найдена.`
      );
      return;
    }

    const requestSummary = summarizeRequest(selectedService, selectedEndpoint, baseUrl);
    appendLog('info', `Выполняю запрос: ${requestSummary}`);

    setIsSubmitting(true);
    setBinaryPayload(undefined);

    try {
      const jsonBody =
        selectedEndpoint.requestKind === 'json'
          ? buildJsonPayload(selectedEndpoint.fields, formState)
          : undefined;

      const multipartBody =
        selectedEndpoint.requestKind === 'multipart'
          ? buildMultipartPayload(new FormData(), selectedEndpoint.fields, formState)
          : undefined;

      const result = await executeRequest({
        baseUrl,
        endpoint: selectedEndpoint,
        bearerToken,
        jsonBody,
        multipartBody
      });

      if (!result.ok) {
        appendLog(
          'error',
          `Запрос завершился с ошибкой ${result.status} ${result.statusText}.`
        );
      } else {
        appendLog('success', 'Запрос выполнен успешно.');
      }

      const details: ResponseDetails = {
        ok: result.ok,
        status: result.status,
        statusText: result.statusText,
        receivedAt: new Date().toISOString(),
        endpointLabel: `${selectedService.name} · ${selectedEndpoint.name}`,
        data: result.data,
        filename: result.filename,
        contentType: result.contentType
      };

      setResponse(details);

      if (result.blob) {
        const suggestedExtension = getExtensionFromContentType(result.contentType);
        const fallbackFilename = `${selectedEndpoint.id}-${new Date()
          .toISOString()
          .replace(/[:.]/g, '-')}.${suggestedExtension}`;
        setBinaryPayload({
          blob: result.blob,
          filename: result.filename ?? fallbackFilename,
          contentType: result.contentType
        });
      }
    } catch (error) {
      appendLog('error', (error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownload = () => {
    if (!binaryPayload) {
      return;
    }
    triggerDownload(
      binaryPayload.blob,
      binaryPayload.filename ?? `download-${Date.now()}`
    );
  };

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <h1 className="app__title">Kinorez API Studio</h1>
          <p className="app__subtitle">
            Управляйте запросами к Kinorez API и Vertical Crop Service через понятный
            пошаговый интерфейс.
          </p>
        </div>
        <div className="app__env">
          <span className="app__env-label">Среда</span>
          <span className="app__env-value">
            Kinorez: {getEnvValue('VITE_KINOREZ_API_URL') || 'не задан'} · Vertical:{' '}
            {getEnvValue('VITE_VERTICAL_CROP_SERVICE_URL') || 'не задан'}
          </span>
        </div>
      </header>

      <StepIndicator steps={steps} activeStep={activeStep} />

      <main className="app__content">
        {activeStep === 0 ? (
          <section className="panel">
            <h2 className="panel__title">1. Выберите сервис</h2>
            <p className="panel__subtitle">
              Определите, к какому серверу вы хотите обратиться. Названия совпадают с
              документацией.
            </p>
            <div className="cards-grid">
              {SERVICES.map((service) => (
                <SelectionCard
                  key={service.id}
                  title={service.name}
                  description={service.description}
                  badge={service.baseUrlEnvKey}
                  active={service.id === selectedServiceId}
                  onClick={() => handleServiceSelect(service)}
                />
              ))}
            </div>
          </section>
        ) : null}

        {activeStep === 1 && selectedService ? (
          <section className="panel">
            <h2 className="panel__title">2. Выберите эндпоинт</h2>
            <p className="panel__subtitle">
              Каждый шаг подробно описан в документации. Названия совпадают и интуитивны.
            </p>
            <div className="cards-grid">
              {selectedService.endpoints.map((endpoint) => (
                <SelectionCard
                  key={endpoint.id}
                  title={endpoint.name}
                  description={endpoint.description}
                  badge={`${endpoint.method} ${endpoint.path}`}
                  active={endpoint.id === selectedEndpointId}
                  onClick={() => handleEndpointSelect(endpoint)}
                />
              ))}
            </div>
          </section>
        ) : null}

        {activeStep === 2 && selectedEndpoint ? (
          <section className="panel">
            <h2 className="panel__title">3. Настройте параметры</h2>
            <p className="panel__subtitle">
              Введите все необходимые параметры эндпоинта. Поля помечены подсказками и
              заполнены базовыми значениями.
            </p>

            <div className="token-field">
              <label className="token-field__label">
                Bearer токен
                <span className="token-field__hint">Обязательное поле</span>
              </label>
              <input
                type="text"
                className="token-field__input"
                placeholder="Например, KINOREZ_API_TOKEN"
                value={bearerToken}
                onChange={(event) => setBearerToken(event.target.value)}
              />
            </div>

            {selectedEndpoint.fields ? (
              <div className="form-grid">
                {selectedEndpoint.fields.map((field) => (
                  <FormField
                    key={field.id}
                    field={field}
                    state={formState}
                    onChange={updateFormValue}
                  />
                ))}
              </div>
            ) : (
              <div className="panel__placeholder">
                Этот эндпоинт не требует дополнительных параметров.
              </div>
            )}
          </section>
        ) : null}

        {activeStep === 3 && selectedService && selectedEndpoint ? (
          <section className="panel">
            <h2 className="panel__title">4. Проверьте и отправьте</h2>
            <p className="panel__subtitle">
              Проверьте сводку запроса и нажмите «Отправить». Ответ и ошибки появятся ниже.
            </p>
            <div className="summary">
              <div className="summary__item">
                <span className="summary__label">Сервис</span>
                <span className="summary__value">{selectedService.name}</span>
              </div>
              <div className="summary__item">
                <span className="summary__label">Эндпоинт</span>
                <span className="summary__value">
                  {selectedEndpoint.method} · {selectedEndpoint.path}
                </span>
              </div>
              <div className="summary__item">
                <span className="summary__label">URL сервиса</span>
                <span className="summary__value">
                  {getEnvValue(selectedService.baseUrlEnvKey) || 'не задан'}
                </span>
              </div>
              <div className="summary__item">
                <span className="summary__label">Bearer токен</span>
                <span className="summary__value summary__value--secret">
                  {bearerToken ? '••••••••••' : 'не указан'}
                </span>
              </div>
            </div>
            <div className="actions">
              <button
                type="button"
                className="button button--ghost"
                onClick={handleBack}
                disabled={isSubmitting}
              >
                Назад
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Отправка…' : 'Отправить запрос'}
              </button>
            </div>
          </section>
        ) : null}

        <div className="layout-grid">
          <ResponsePanel
            response={response}
            hasBinary={Boolean(binaryPayload)}
            onDownload={binaryPayload ? handleDownload : undefined}
          />
          <LogPanel entries={logs} onClear={clearLogs} />
        </div>
      </main>

      <footer className="app__footer">
        <span>© {new Date().getFullYear()} Kinorez Tools</span>
        <span>UI подготовлен специально под документацию из Docs_api.docx</span>
      </footer>
      <nav className="wizard-controls">
        <button
          type="button"
          className="button button--ghost"
          onClick={handleBack}
          disabled={activeStep === 0}
        >
          Назад
        </button>
        <button
          type="button"
          className="button button--primary"
          onClick={handleNext}
          disabled={activeStep === steps.length - 1}
        >
          Далее
        </button>
      </nav>
    </div>
  );
};

export default App;

