export type HttpMethod = 'GET' | 'POST';

export type RequestKind = 'none' | 'json' | 'multipart';

export interface DependsOn {
  fieldId: string;
  value: unknown;
}

interface BaseField {
  id: string;
  label: string;
  description?: string;
  dependsOn?: DependsOn;
}

export interface StringField extends BaseField {
  type: 'string' | 'textarea';
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
}

export interface NumberField extends BaseField {
  type: 'number';
  required?: boolean;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
}

export interface BooleanField extends BaseField {
  type: 'boolean';
  defaultValue?: boolean;
}

export interface FileField extends BaseField {
  type: 'file';
  accept?: string;
  required?: boolean;
}

export interface GroupField extends BaseField {
  type: 'group';
  fields: FieldDefinition[];
}

export type FieldDefinition =
  | StringField
  | NumberField
  | BooleanField
  | FileField
  | GroupField;

export interface EndpointDefinition {
  id: string;
  name: string;
  description: string;
  method: HttpMethod;
  path: string;
  requestKind: RequestKind;
  fields?: FieldDefinition[];
  binaryResponse?: boolean;
}

export interface ServiceDefinition {
  id: string;
  name: string;
  description: string;
  endpoints: EndpointDefinition[];
  baseUrlEnvKey: string;
}

