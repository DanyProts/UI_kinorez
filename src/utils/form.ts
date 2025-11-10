import { FieldDefinition, GroupField } from '../types';

export type FormState = Record<string, unknown>;

export const buildInitialFormState = (fields?: FieldDefinition[]): FormState => {
  if (!fields) {
    return {};
  }

  return fields.reduce<FormState>((acc, field) => {
    switch (field.type) {
      case 'boolean':
        acc[field.id] = field.defaultValue ?? false;
        break;
      case 'number':
        acc[field.id] =
          field.defaultValue !== undefined ? String(field.defaultValue) : '';
        break;
      case 'string':
      case 'textarea':
        acc[field.id] = field.defaultValue ?? '';
        break;
      case 'file':
        acc[field.id] = null;
        break;
      case 'group':
        acc[field.id] = buildInitialFormState(field.fields);
        break;
      default:
        acc[field.id] = '';
    }
    return acc;
  }, {});
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getFieldState = (
  state: FormState,
  field: FieldDefinition
): unknown => {
  if (!(field.id in state)) {
    return undefined;
  }

  return state[field.id];
};

const getDependentValue = (
  state: FormState,
  fieldId: string
): unknown => {
  if (fieldId in state) {
    return state[fieldId];
  }

  for (const value of Object.values(state)) {
    if (isObject(value)) {
      const nested = getDependentValue(value as FormState, fieldId);
      if (nested !== undefined) {
        return nested;
      }
    }
  }

  return undefined;
};

export const shouldShowField = (
  field: FieldDefinition,
  state: FormState
): boolean => {
  if (!field.dependsOn) {
    return true;
  }

  return getDependentValue(state, field.dependsOn.fieldId) === field.dependsOn.value;
};

const parsePrimitive = (field: FieldDefinition, value: unknown): unknown => {
  if (value === undefined || value === null) {
    return value;
  }

  switch (field.type) {
    case 'number': {
      const str = String(value).trim();
      if (!str.length) {
        return undefined;
      }
      const parsed = Number(str);
      return Number.isFinite(parsed) ? parsed : undefined;
    }
    case 'boolean':
      return Boolean(value);
    case 'string':
    case 'textarea':
      return String(value);
    default:
      return value;
  }
};

export const buildJsonPayload = (
  fields: FieldDefinition[] | undefined,
  state: FormState
): Record<string, unknown> => {
  if (!fields) {
    return {};
  }

  return fields.reduce<Record<string, unknown>>((payload, field) => {
    if (!shouldShowField(field, state)) {
      return payload;
    }

    const raw = getFieldState(state, field);

    switch (field.type) {
      case 'group': {
        if (!isObject(raw)) {
          return payload;
        }
        const nested = buildJsonPayload(
          (field as GroupField).fields,
          raw as FormState
        );
        if (Object.keys(nested).length > 0) {
          payload[field.id] = nested;
        }
        break;
      }
      case 'file':
        break;
      default: {
        const parsed = parsePrimitive(field, raw);
        if (parsed !== undefined) {
          payload[field.id] = parsed;
        }
      }
    }

    return payload;
  }, {});
};

export const buildMultipartPayload = (
  formData: FormData,
  fields: FieldDefinition[] | undefined,
  state: FormState
): FormData => {
  if (!fields) {
    return formData;
  }

  fields.forEach((field) => {
    if (!shouldShowField(field, state)) {
      return;
    }

    const raw = getFieldState(state, field);

    switch (field.type) {
      case 'file':
        if (raw instanceof File) {
          formData.append(field.id, raw);
        }
        break;
      case 'group': {
        if (!isObject(raw)) {
          return;
        }
        const nested = buildJsonPayload(field.fields, raw as FormState);
        if (Object.keys(nested).length > 0) {
          formData.append(field.id, JSON.stringify(nested));
        }
        break;
      }
      case 'boolean':
        formData.append(field.id, String(Boolean(raw)));
        break;
      case 'number':
      case 'string':
      case 'textarea': {
        const parsed = parsePrimitive(field, raw);
        if (parsed !== undefined) {
          formData.append(field.id, String(parsed));
        }
        break;
      }
      default:
        break;
    }
  });

  return formData;
};

