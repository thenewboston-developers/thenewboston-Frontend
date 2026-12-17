import {Form, Formik, FormikHelpers} from 'formik';

import {performBountyTransition} from 'api/marketplace';
import Button, {ButtonColor, ButtonType} from 'components/Button';
import {Input, Textarea} from 'components/FormElements';
import {ModalBody, ModalFooter} from 'components/Modal';
import {ToastType} from 'enums';
import {SFC} from 'types';
import {Bounty} from 'types/marketplace';
import {
  GITHUB_PULL_REQUEST_PATTERN,
  isSafeHttpsUrl,
  MARKETPLACE_LIMITS,
  parseApiError,
  sendWithRequestId,
  splitLinks,
} from 'utils/marketplace';
import {displayToast} from 'utils/toasts';
import yup from 'utils/yup';

import * as S from '../Styles';

export interface SubmitWorkProps {
  bounty: Bounty;
  close(): void;
  onConflict(): void;
  onSubmitted(bounty: Bounty): void;
}

interface SubmitWorkValues {
  deliverable_urls: string;
  instructions: string;
  pull_request_url: string;
  summary: string;
  testing_notes: string;
}

const INITIAL_VALUES: SubmitWorkValues = {
  deliverable_urls: '',
  instructions: '',
  pull_request_url: '',
  summary: '',
  testing_notes: '',
};

const VALIDATION_SCHEMA = yup.object({
  deliverable_urls: yup
    .string()
    .test(
      'deliverable-urls',
      `Add up to ${MARKETPLACE_LIMITS.maxDeliverableLinks} https:// links.`,
      (value) =>
        splitLinks(value ?? '').length <= MARKETPLACE_LIMITS.maxDeliverableLinks &&
        splitLinks(value ?? '').every(isSafeHttpsUrl),
    ),
  instructions: yup.string().max(MARKETPLACE_LIMITS.instructions),
  pull_request_url: yup.string().trim().matches(GITHUB_PULL_REQUEST_PATTERN, {
    excludeEmptyString: true,
    message: 'Enter a GitHub pull request, like https://github.com/owner/repo/pull/1.',
  }),
  summary: yup.string().trim().max(MARKETPLACE_LIMITS.summary).required('Summarize what you delivered.'),
  testing_notes: yup.string().max(MARKETPLACE_LIMITS.notes),
});

const SubmitWork: SFC<SubmitWorkProps> = ({bounty, className, close, onConflict, onSubmitted}) => {
  const isRevision = bounty.status === 'revision_requested';

  const handleSubmit = async (values: SubmitWorkValues, helpers: FormikHelpers<SubmitWorkValues>) => {
    try {
      const updatedBounty = await sendWithRequestId(`${bounty.id}:submit:${bounty.version}`, (requestId) =>
        performBountyTransition(bounty.id, 'submit', {
          deliverable_urls: splitLinks(values.deliverable_urls),
          expected_version: bounty.version,
          instructions: values.instructions.trim(),
          pull_request_url: values.pull_request_url.trim(),
          request_id: requestId,
          summary: values.summary.trim(),
          testing_notes: values.testing_notes.trim(),
        }),
      );
      displayToast('Work submitted. The creator will review it.', ToastType.SUCCESS);
      onSubmitted(updatedBounty);
    } catch (error) {
      const {fieldErrors, message, status} = parseApiError(error, 'Your work could not be submitted. Try again.');
      if (status === 409) {
        onConflict();
        return;
      }
      helpers.setErrors(fieldErrors);
      if (!Object.keys(fieldErrors).length) displayToast(message, ToastType.ERROR);
    }
  };

  return (
    <S.FormModal className={className} close={close} header={isRevision ? 'Submit revised work' : 'Submit work'}>
      <Formik initialValues={INITIAL_VALUES} onSubmit={handleSubmit} validationSchema={VALIDATION_SCHEMA}>
        {({dirty, errors, isSubmitting, isValid, touched}) => (
          <Form>
            <ModalBody>
              <S.ModalIntro>
                Share where the work is and how to check it. Links are shown as text for the creator to open; nothing
                you submit is run or fetched by thenewboston.
              </S.ModalIntro>
              <S.FormFields>
                <Textarea
                  errors={errors}
                  isRequired
                  label="Summary"
                  maxLength={MARKETPLACE_LIMITS.summary}
                  name="summary"
                  placeholder="What you built or fixed, and how it meets the acceptance criteria"
                  touched={touched}
                />
                <Input errors={errors} label="Pull request" name="pull_request_url" touched={touched} />
                <Textarea
                  errors={errors}
                  label="Other deliverables (one link per line, up to 5)"
                  name="deliverable_urls"
                  touched={touched}
                />
                <Textarea
                  errors={errors}
                  label="Testing notes"
                  maxLength={MARKETPLACE_LIMITS.notes}
                  name="testing_notes"
                  touched={touched}
                />
                <Textarea
                  errors={errors}
                  label="Instructions for the creator"
                  maxLength={MARKETPLACE_LIMITS.instructions}
                  name="instructions"
                  touched={touched}
                />
              </S.FormFields>
            </ModalBody>
            <ModalFooter>
              <Button color={ButtonColor.secondary} disabled={isSubmitting} onClick={close} text="Cancel" />
              <Button
                dirty={dirty}
                isSubmitting={isSubmitting}
                isValid={isValid}
                text="Submit for review"
                type={ButtonType.submit}
              />
            </ModalFooter>
          </Form>
        )}
      </Formik>
    </S.FormModal>
  );
};

export default SubmitWork;
