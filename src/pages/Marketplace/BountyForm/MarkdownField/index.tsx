import {useId, useState} from 'react';
import {useField} from 'formik';

import {SFC} from 'types';

import Markdown from '../../components/Markdown';
import * as S from '../Styles';

export interface MarkdownFieldProps {
  description?: string;
  isRequired?: boolean;
  label: string;
  maxLength: number;
  name: string;
  rows?: number;
}

/**
 * A Formik textarea for markdown, with a preview rendered the way the bounty page shows it.
 */
const MarkdownField: SFC<MarkdownFieldProps> = ({
  className,
  description,
  isRequired = false,
  label,
  maxLength,
  name,
  rows = 8,
}) => {
  const [field, meta] = useField<string>(name);
  const [isPreview, setIsPreview] = useState(false);
  const fieldId = useId();
  const hasError = !!meta.error && meta.touched;

  return (
    <S.Field className={className}>
      <S.LabelRow>
        <S.Label htmlFor={fieldId}>
          {label}
          {isRequired && <S.Required aria-hidden="true">*</S.Required>}
        </S.Label>
        <S.ModeToggle role="group" aria-label={`${label} mode`}>
          <S.ModeButton
            $isActive={!isPreview}
            aria-pressed={!isPreview}
            onClick={() => setIsPreview(false)}
            type="button"
          >
            Write
          </S.ModeButton>
          <S.ModeButton $isActive={isPreview} aria-pressed={isPreview} onClick={() => setIsPreview(true)} type="button">
            Preview
          </S.ModeButton>
        </S.ModeToggle>
      </S.LabelRow>
      {description && <S.Help>{description}</S.Help>}
      {isPreview ? (
        <S.Preview>
          {field.value.trim() ? <Markdown>{field.value}</Markdown> : <S.Help>Nothing to preview yet.</S.Help>}
        </S.Preview>
      ) : (
        <S.Textarea
          {...field}
          $hasError={hasError}
          aria-describedby={hasError ? `${fieldId}-error` : undefined}
          aria-invalid={hasError}
          aria-required={isRequired}
          id={fieldId}
          maxLength={maxLength}
          rows={rows}
        />
      )}
      <S.FieldFooter>
        <S.Error id={`${fieldId}-error`}>{hasError ? meta.error : ''}</S.Error>
        <S.Counter>
          {field.value.length.toLocaleString()} / {maxLength.toLocaleString()}
        </S.Counter>
      </S.FieldFooter>
    </S.Field>
  );
};

export default MarkdownField;
