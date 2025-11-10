import { EndpointDefinition } from '../types';

export interface ExecuteRequestParams {
  baseUrl: string;
  endpoint: EndpointDefinition;
  bearerToken: string;
  jsonBody?: Record<string, unknown>;
  multipartBody?: FormData;
  signal?: AbortSignal;
}

export interface ApiResponse {
  ok: boolean;
  status: number;
  statusText: string;
  headers: Headers;
  data?: unknown;
  blob?: Blob;
  filename?: string;
  contentType?: string;
}

const buildUrl = (baseUrl: string, path: string): string => {
  try {
    return new URL(path, baseUrl).toString();
  } catch (error) {
    throw new Error(
      `Не удалось сформировать URL. Проверьте переменные окружения. Детали: ${
        (error as Error).message
      }`
    );
  }
};

const extractFilename = (headers: Headers): string | undefined => {
  const disposition = headers.get('content-disposition');
  if (!disposition) {
    return undefined;
  }
  const match = disposition.match(/filename\\*=UTF-8''([^;]+)|filename=\"?([^\";]+)\"?/i);
  if (!match) {
    return undefined;
  }
  return decodeURIComponent(match[1] ?? match[2] ?? '').replace(/\\s+/g, '_');
};

export const executeRequest = async ({
  baseUrl,
  endpoint,
  bearerToken,
  jsonBody,
  multipartBody,
  signal
}: ExecuteRequestParams): Promise<ApiResponse> => {
  const url = buildUrl(baseUrl, endpoint.path);
  const headers = new Headers();

  if (bearerToken.trim().length) {
    headers.set('Authorization', `Bearer ${bearerToken.trim()}`);
  }

  let body: BodyInit | undefined;

  if (endpoint.requestKind === 'json') {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(jsonBody ?? {});
  } else if (endpoint.requestKind === 'multipart') {
    body = multipartBody ?? new FormData();
  }

  try {
    const response = await fetch(url, {
      method: endpoint.method,
      headers,
      body,
      signal
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson =
      contentType.includes('application/json') || contentType.includes('+json');
    const shouldTreatAsBinary = endpoint.binaryResponse && !isJson;

    const contentTypeHeader = response.headers.get('content-type') ?? undefined;

    if (shouldTreatAsBinary) {
      const blob = await response.blob();
      return {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        blob,
        filename: extractFilename(response.headers),
        contentType: contentTypeHeader
      };
    }

    if (isJson) {
      const text = await response.text();
      const data = text.length ? JSON.parse(text) : null;
      return {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        data,
        contentType: contentTypeHeader
      };
    }

    const blob = await response.blob();
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      blob,
      filename: extractFilename(response.headers),
      contentType: contentTypeHeader
    };
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      throw new Error('Запрос прерван пользователем.');
    }
    throw new Error(
      `Сетевая ошибка или CORS. Проверьте доступность сервиса. Детали: ${
        (error as Error).message
      }`
    );
  }
};

