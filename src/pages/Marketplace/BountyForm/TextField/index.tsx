import {ReactNode, useId} from 'react';
import {useField} from 'formik';

import {SFC} from 'types';

import * as S from '../Styles';

export interface TextFieldProps {
  children?: ReactNode;
  description?: string;
  isRequired?: boolean;
  label: string;
  maxLength?: number;
  min?: number | string;
  name: string;
  placeholder?: string;
  type?: 'datetime-local' | 'number' | 'select' | 'text' | 'url';
}

/**
 * A Formik input or select with its label, help text and error tied to it for assistive technology.
 */
const TextField: SFC<TextFieldProps> = ({
  children,
  className,
  description,
  isRequired = false,
  label,
  maxLength,
  min,
  name,
  placeholder,
  type = 'text',
}) => {
  const [field, meta] = useField<string>(name);
  const fieldId = useId();
  const hasError = !!meta.error && meta.touched;
  const describedBy = [description ? `${fieldId}-help` : '', hasError ? `${fieldId}-error` : '']
    .filter(Boolean)
    .join(' ');
  const controlProps = {
    ...field,
    $hasError: hasError,
    'aria-describedby': describedBy || undefined,
    'aria-invalid': hasError,
    'aria-required': isRequired,
    id: fieldId,
  };

  return (
    <S.Field className={className}>
      <S.Label htmlFor={fieldId}>
        {label}
        {isRequired && <S.Required aria-hidden="true">*</S.Required>}
      </S.Label>
      {type === 'select' ? (
        <S.Select {...controlProps}>{children}</S.Select>
      ) : (
        <S.Input {...controlProps} maxLength={maxLength} min={min} placeholder={placeholder} type={type} />
      )}
      {description && <S.Help id={`${fieldId}-help`}>{description}</S.Help>}
      {hasError && <S.Error id={`${fieldId}-error`}>{meta.error}</S.Error>}
    </S.Field>
  );
};

export default TextField;
