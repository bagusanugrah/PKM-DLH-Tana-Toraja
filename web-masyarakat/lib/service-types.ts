export type CustomFieldType = 'text' | 'textarea' | 'file' | 'number' | 'date' | 'select';

export interface CustomFormField {
  id: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  options?: string[];
}

export interface ServiceStepConfig {
  id: string;
  title: string;
  type: 'info' | 'form' | 'status';
  content: string;
  fields?: CustomFormField[];
}
