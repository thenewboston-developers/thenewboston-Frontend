import {Form, Formik, FormikHelpers} from 'formik';

import {applyToBounty} from 'api/marketplace';
import Button, {ButtonColor, ButtonType} from 'components/Button';
import {Input, Textarea} from 'components/FormElements';
import {ModalBody, ModalFooter} from 'components/Modal';
import {ToastType} from 'enums';
import {SFC} from 'types';
import {Bounty} from 'types/marketplace';
import {
  formatTnb,
  isSafeHttpsUrl,
  MARKETPLACE_LIMITS,
  parseApiError,
  sendWithRequestId,
  splitLinks,
} from 'utils/marketplace';
import {displayToast} from 'utils/toasts';
import yup from 'utils/yup';

import * as S from '../Styles';

export interface ApplyFormProps {
  bounty: Bounty;
  close(): void;
  onApplied(): void;
}

interface ApplyFormValues {
  estimated_days: string;
  experience: string;
  links: string;
  proposal: string;
}

const INITIAL_VALUES: ApplyFormValues = {estimated_days: '', experience: '', links: '', proposal: ''};

const VALIDATION_SCHEMA = yup.object({
  estimated_days: yup
    .number()
    .typeError('Enter a number of days.')
    .integer('Enter a whole number of days.')
    .min(1, 'Enter at least 1 day.')
    .max(MARKETPLACE_LIMITS.estimatedDays, `Enter at most ${MARKETPLACE_LIMITS.estimatedDays} days.`)
    .required('Estimate how long the work will take.'),
  experience: yup.string().max(MARKETPLACE_LIMITS.experience),
  links: yup
    .string()
    .test(
      'links',
      `Add up to ${MARKETPLACE_LIMITS.maxApplicationLinks} https:// links.`,
      (value) =>
        splitLinks(value ?? '').length <= MARKETPLACE_LIMITS.maxApplicationLinks &&
        splitLinks(value ?? '').every(isSafeHttpsUrl),
    ),
  proposal: yup.string().trim().max(MARKETPLACE_LIMITS.proposal).required('Explain how you would approach the work.'),
});

const ApplyForm: SFC<ApplyFormProps> = ({bounty, className, close, onApplied}) => {
  const handleSubmit = async (values: ApplyFormValues, helpers: FormikHelpers<ApplyFormValues>) => {
    try {
      await sendWithRequestId(`apply:${bounty.id}`, (requestId) =>
        applyToBounty(bounty.id, {
          estimated_days: Number(values.estimated_days),
          experience: values.experience.trim(),
          links: splitLinks(values.links),
          proposal: values.proposal.trim(),
          request_id: requestId,
        }),
      );
      displayToast('Application sent. The creator will be notified.', ToastType.SUCCESS);
      onApplied();
    } catch (error) {
      const {fieldErrors, message} = parseApiError(error, 'Your application could not be sent. Try again.');
      helpers.setErrors(fieldErrors);
      if (!Object.keys(fieldErrors).length) displayToast(message, ToastType.ERROR);
    }
  };

  return (
    <S.FormModal className={className} close={close} header="Apply to this bounty">
      <Formik initialValues={INITIAL_VALUES} onSubmit={handleSubmit} validationSchema={VALIDATION_SCHEMA}>
        {({dirty, errors, isSubmitting, isValid, touched}) => (
          <Form>
            <ModalBody>
              <S.ModalIntro>
                The creator reviews every application before choosing a developer. If you are selected, you have{' '}
                {bounty.work_duration_days.toLocaleString()} days to deliver, and {formatTnb(bounty.reward)} is paid
                when the creator approves your work.
              </S.ModalIntro>
              <S.FormFields>
                <Textarea
                  errors={errors}
                  isRequired
                  label="Proposal"
                  maxLength={MARKETPLACE_LIMITS.proposal}
                  name="proposal"
                  placeholder="How you would approach the work, and what you would deliver"
                  touched={touched}
                />
                <Textarea
                  errors={errors}
                  label="Relevant experience"
                  maxLength={MARKETPLACE_LIMITS.experience}
                  name="experience"
                  touched={touched}
                />
                <Textarea
                  errors={errors}
                  label="Links to past work (one per line, up to 3)"
                  name="links"
                  placeholder="https://github.com/you/project"
                  touched={touched}
                />
                <Input
                  errors={errors}
                  isRequired
                  label="Estimated days"
                  name="estimated_days"
                  touched={touched}
                  type="number"
                />
              </S.FormFields>
            </ModalBody>
            <ModalFooter>
              <Button color={ButtonColor.secondary} disabled={isSubmitting} onClick={close} text="Cancel" />
              <Button
                dirty={dirty}
                isSubmitting={isSubmitting}
                isValid={isValid}
                text="Send application"
                type={ButtonType.submit}
              />
            </ModalFooter>
          </Form>
        )}
      </Formik>
    </S.FormModal>
  );
};

export default ApplyForm;
