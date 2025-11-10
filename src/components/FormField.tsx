import { ChangeEvent } from 'react';
import { FieldDefinition, GroupField } from '../types';
import { FormState, shouldShowField } from '../utils/form';
import './FormField.css';

interface FormFieldProps {
  field: FieldDefinition;
  state: FormState;
  onChange: (path: string[], value: unknown) => void;
  basePath?: string[];
}

const getValue = (state: FormState, path: string[]): unknown => {
  return path.reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, state);
};

const renderNumberValue = (value: unknown): string => {
  if (typeof value === 'number') {
    return String(value);
  }
  if (typeof value === 'string') {
    return value;
  }
  return '';
};

const renderStringValue = (value: unknown): string => {
  if (typeof value === 'string') {
    return value;
  }
  if (value === undefined || value === null) {
    return '';
  }
  return String(value);
};

const handleTextChange =
  (path: string[], onChange: (path: string[], value: unknown) => void) =>
  (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange(path, event.target.value);
  };

const handleNumberChange =
  (path: string[], onChange: (path: string[], value: unknown) => void) =>
  (event: ChangeEvent<HTMLInputElement>) => {
    onChange(path, event.target.value);
  };

const handleBooleanChange =
  (path: string[], onChange: (path: string[], value: unknown) => void) =>
  (event: ChangeEvent<HTMLInputElement>) => {
    onChange(path, event.target.checked);
  };

const handleFileChange =
  (path: string[], onChange: (path: string[], value: unknown) => void) =>
  (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    onChange(path, file);
  };

export const FormField = ({
  field,
  state,
  onChange,
  basePath = []
}: FormFieldProps) => {
  if (!shouldShowField(field, state)) {
    return null;
  }

  const path = [...basePath, field.id];
  const value = getValue(state, path);

  if (field.type === 'group') {
    return (
      <fieldset className="form-fieldset">
        <legend className="form-fieldset__legend">{field.label}</legend>
        {field.description ? (
          <p className="form-field__description">{field.description}</p>
        ) : null}
        <div className="form-grid">
          {(field as GroupField).fields.map((child) => (
            <FormField
              key={child.id}
              field={child}
              state={state}
              onChange={onChange}
              basePath={path}
            />
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <label className="form-field">
      <span className="form-field__label">
        {field.label}
        {'required' in field && field.required ? (
          <span className="form-field__required">*</span>
        ) : null}
      </span>
      {field.description ? (
        <span className="form-field__description">{field.description}</span>
      ) : null}

      {field.type === 'boolean' ? (
        <label className="form-switch">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={handleBooleanChange(path, onChange)}
          />
          <span className="form-switch__slider" />
          <span className="form-switch__text">
            {Boolean(value) ? 'Включено' : 'Выключено'}
          </span>
        </label>
      ) : null}

      {field.type === 'number' ? (
        <input
          type="number"
          inputMode="decimal"
          className="form-input"
          value={renderNumberValue(value)}
          onChange={handleNumberChange(path, onChange)}
          min={'min' in field && field.min !== undefined ? field.min : undefined}
          max={'max' in field && field.max !== undefined ? field.max : undefined}
          step={'step' in field && field.step !== undefined ? field.step : 'any'}
        />
      ) : null}

      {field.type === 'string' ? (
        <input
          type="text"
          className="form-input"
          value={renderStringValue(value)}
          placeholder={field.placeholder}
          onChange={handleTextChange(path, onChange)}
        />
      ) : null}

      {field.type === 'textarea' ? (
        <textarea
          className="form-textarea"
          value={renderStringValue(value)}
          placeholder={field.placeholder}
          rows={4}
          onChange={handleTextChange(path, onChange)}
        />
      ) : null}

      {field.type === 'file' ? (
        <input
          type="file"
          className="form-input form-input--file"
          accept={field.accept}
          onChange={handleFileChange(path, onChange)}
        />
      ) : null}
    </label>
  );
};

export default FormField;

