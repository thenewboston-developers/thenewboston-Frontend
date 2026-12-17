import {useEffect, useRef, useState} from 'react';
import {useNavigate, useParams} from 'react-router-dom';
import {Form, Formik, FormikHelpers, FormikProps} from 'formik';

import {createBounty, getBounty, performBountyTransition, updateBountyDraft} from 'api/marketplace';
import Callout, {CalloutType} from 'components/Callout';
import {ToastType} from 'enums';
import {SFC} from 'types';
import {Bounty, BountyCategory, BountyDifficulty, BountyDraftFields} from 'types/marketplace';
import {
  BOUNTY_CATEGORY_LABELS,
  BOUNTY_DIFFICULTY_LABELS,
  formatTnb,
  GITHUB_ISSUE_PATTERN,
  GITHUB_REPOSITORY_PATTERN,
  MARKETPLACE_LIMITS,
  normalizeSkill,
  parseApiError,
  sendWithRequestId,
  SKILL_PATTERN,
  toIsoDeadline,
  toLocalInputValue,
} from 'utils/marketplace';
import {displayToast} from 'utils/toasts';
import {getBountyPath} from 'utils/urls';
import yup from 'utils/yup';

import ActionModal from '../components/ActionModal';
import SkillTags from '../components/SkillTags';
import StatePanel from '../components/StatePanel';
import useTnbBalance from '../hooks/useTnbBalance';

import MarkdownField from './MarkdownField';
import * as S from './Styles';
import TextField from './TextField';

export interface BountyFormValues {
  acceptance_criteria: string;
  additional_instructions: string;
  application_deadline: string;
  category: BountyCategory | '';
  description: string;
  difficulty: BountyDifficulty;
  issue_url: string;
  repository_url: string;
  reward: string;
  skills: string;
  title: string;
  work_duration_days: string;
}

const HOUR_MS = 60 * 60 * 1000;
const MAX_DEADLINE_DAYS = 90;

const getDefaultDeadline = () => toLocalInputValue(new Date(Date.now() + 14 * 24 * HOUR_MS));

const getInitialValues = (bounty: Bounty | null): BountyFormValues => ({
  acceptance_criteria: bounty?.acceptance_criteria ?? '',
  additional_instructions: bounty?.additional_instructions ?? '',
  application_deadline: bounty ? toLocalInputValue(new Date(bounty.application_deadline)) : getDefaultDeadline(),
  category: bounty?.category ?? '',
  description: bounty?.description ?? '',
  difficulty: bounty?.difficulty ?? 'intermediate',
  issue_url: bounty?.issue_url ?? '',
  repository_url: bounty?.repository_url ?? '',
  reward: bounty ? String(bounty.reward) : '',
  skills: bounty?.skills.join(', ') ?? '',
  title: bounty?.title ?? '',
  work_duration_days: bounty ? String(bounty.work_duration_days) : '7',
});

export const parseSkills = (value: string): string[] =>
  Array.from(new Set(value.split(',').map(normalizeSkill).filter(Boolean)));

const toRequestFields = (values: BountyFormValues): BountyDraftFields => ({
  acceptance_criteria: values.acceptance_criteria.trim(),
  additional_instructions: values.additional_instructions.trim(),
  application_deadline: toIsoDeadline(values.application_deadline),
  category: values.category as BountyCategory,
  description: values.description.trim(),
  difficulty: values.difficulty,
  issue_url: values.issue_url.trim(),
  repository_url: values.repository_url.trim(),
  reward: Number(values.reward),
  skills: parseSkills(values.skills),
  title: values.title.trim(),
  work_duration_days: Number(values.work_duration_days),
});

export const VALIDATION_SCHEMA = yup.object({
  acceptance_criteria: yup
    .string()
    .trim()
    .max(MARKETPLACE_LIMITS.acceptanceCriteria)
    .required('List what the work must do to be approved.'),
  additional_instructions: yup.string().max(MARKETPLACE_LIMITS.instructions),
  application_deadline: yup
    .string()
    .required('Choose when applications close.')
    .test('deadline-range', 'Choose a time between 1 hour and 90 days from now.', (value) => {
      const time = value ? new Date(value).getTime() : NaN;
      if (Number.isNaN(time)) return false;
      return time >= Date.now() + HOUR_MS && time <= Date.now() + MAX_DEADLINE_DAYS * 24 * HOUR_MS;
    }),
  category: yup.string().required('Choose a category.'),
  description: yup.string().trim().max(MARKETPLACE_LIMITS.description).required('Describe the work.'),
  difficulty: yup.string().required(),
  issue_url: yup.string().trim().matches(GITHUB_ISSUE_PATTERN, {
    excludeEmptyString: true,
    message: 'Enter a GitHub issue, like https://github.com/owner/repo/issues/1.',
  }),
  repository_url: yup.string().trim().matches(GITHUB_REPOSITORY_PATTERN, {
    excludeEmptyString: true,
    message: 'Enter a GitHub repository, like https://github.com/owner/repo.',
  }),
  reward: yup
    .number()
    .typeError('Enter a reward in TNB.')
    .integer('Enter a whole number of TNB.')
    .min(1, 'The reward must be at least 1 TNB.')
    .max(
      MARKETPLACE_LIMITS.maxReward,
      `The reward can be at most ${MARKETPLACE_LIMITS.maxReward.toLocaleString()} TNB.`,
    )
    .required('Enter a reward in TNB.'),
  skills: yup
    .string()
    .test(
      'skill-count',
      `Add up to ${MARKETPLACE_LIMITS.maxSkills} skills.`,
      (value) => parseSkills(value ?? '').length <= MARKETPLACE_LIMITS.maxSkills,
    )
    .test('skill-format', 'Skills use letters, numbers and + # . / - only, up to 32 characters each.', (value) =>
      parseSkills(value ?? '').every((skill) => SKILL_PATTERN.test(skill)),
    ),
  title: yup.string().trim().max(MARKETPLACE_LIMITS.title).required('Give the bounty a title.'),
  work_duration_days: yup
    .number()
    .typeError('Enter a number of days.')
    .integer('Enter a whole number of days.')
    .min(1, 'Allow at least 1 day.')
    .max(MARKETPLACE_LIMITS.maxWorkDurationDays, `Allow at most ${MARKETPLACE_LIMITS.maxWorkDurationDays} days.`)
    .required('Enter how many days the developer has.'),
});

const BountyForm: SFC = ({className}) => {
  // One create request per visit to the page, so a retried save never makes a second draft
  const [createIntent] = useState(() => `create:${crypto.randomUUID()}`);
  const [draft, setDraft] = useState<Bounty | null>(null);
  const [isConfirmingPublish, setIsConfirmingPublish] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const {balance, refreshBalance} = useTnbBalance();
  const {bountyId} = useParams();
  const formRef = useRef<FormikProps<BountyFormValues>>(null);
  const isEditing = bountyId !== undefined;
  const navigate = useNavigate();

  useEffect(() => {
    if (!isEditing) return;
    const controller = new AbortController();

    getBounty(Number(bountyId), controller.signal)
      .then((response) => {
        if (!response.permitted_actions.includes('edit')) {
          setLoadError('Only the creator can edit a bounty, and only while it is a draft.');
          return;
        }
        setDraft(response);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError(parseApiError(error, 'The draft could not be loaded.').message);
      });

    return () => controller.abort();
  }, [bountyId, isEditing]);

  const applyErrors = (error: unknown, helpers: Pick<FormikHelpers<BountyFormValues>, 'setErrors' | 'setTouched'>) => {
    const {fieldErrors, message} = parseApiError(error, 'The bounty could not be saved. Try again.');
    if (Object.keys(fieldErrors).length) {
      helpers.setErrors(fieldErrors);
      helpers.setTouched(Object.fromEntries(Object.keys(fieldErrors).map((field) => [field, true])), false);
    }
    displayToast(message, ToastType.ERROR);
  };

  const handlePublishConfirm = async () => {
    const form = formRef.current;
    if (!form) return;
    let saved: Bounty;
    try {
      saved = await saveDraft(form.values);
    } catch (error) {
      setIsConfirmingPublish(false);
      applyErrors(error, form);
      return;
    }
    try {
      await sendWithRequestId(`${saved.id}:publish:${saved.version}`, (requestId) =>
        performBountyTransition(saved.id, 'publish', {expected_version: saved.version, request_id: requestId}),
      );
      refreshBalance();
      displayToast(`Bounty published. ${formatTnb(saved.reward)} is now held in escrow.`, ToastType.SUCCESS);
      navigate(getBountyPath(saved.id));
    } catch (error) {
      setIsConfirmingPublish(false);
      const {message, status} = parseApiError(error, 'The bounty was saved as a draft but could not be published.');
      displayToast(
        status === 409 ? 'The draft changed while you were editing it. Review it and publish again.' : message,
        ToastType.ERROR,
      );
    }
  };

  const handleReviewClick = async (form: FormikProps<BountyFormValues>) => {
    const errors = await form.validateForm();
    if (Object.keys(errors).length) {
      form.setTouched(Object.fromEntries(Object.keys(errors).map((field) => [field, true])), false);
      return;
    }
    setIsConfirmingPublish(true);
  };

  const handleSaveDraft = async (values: BountyFormValues, helpers: FormikHelpers<BountyFormValues>) => {
    try {
      const saved = await saveDraft(values);
      displayToast('Draft saved. Nothing is reserved until you publish.', ToastType.SUCCESS);
      navigate(getBountyPath(saved.id));
    } catch (error) {
      applyErrors(error, helpers);
    }
  };

  // Creates the draft the first time and updates it afterwards, so publishing after a failed attempt keeps one draft
  const saveDraft = async (values: BountyFormValues): Promise<Bounty> => {
    const fields = toRequestFields(values);
    const saved = draft
      ? await updateBountyDraft(draft.id, fields)
      : await sendWithRequestId(createIntent, (requestId) => createBounty({...fields, request_id: requestId}));
    setDraft(saved);
    return saved;
  };

  const renderFunding = (values: BountyFormValues) => {
    const reward = Number(values.reward);
    const hasReward = Number.isInteger(reward) && reward > 0;
    const isShort = hasReward && balance !== null && balance < reward;

    return (
      <S.Panel aria-labelledby="bounty-funding">
        <S.PanelTitle id="bounty-funding">Funding</S.PanelTitle>
        <S.Summary>
          <dt>Your TNB balance</dt>
          <dd>{balance === null ? '…' : formatTnb(balance)}</dd>
          <dt>Reserved when published</dt>
          <dd>{hasReward ? formatTnb(reward) : '—'}</dd>
          <dt>Balance after publishing</dt>
          <dd>{hasReward && balance !== null ? formatTnb(Math.max(0, balance - reward)) : '—'}</dd>
        </S.Summary>
        {isShort ? (
          <Callout type={CalloutType.ERROR}>
            Your balance is below the reward. You can save a draft now and publish once your wallet holds{' '}
            {formatTnb(reward)}.
          </Callout>
        ) : (
          <S.Help>
            Publishing moves the full reward into escrow. It is paid to the developer when you approve their work, or
            refunded to you if you cancel before selecting anyone or the bounty expires.
          </S.Help>
        )}
      </S.Panel>
    );
  };

  if (loadError) {
    return (
      <S.Container className={className}>
        <S.Content>
          <StatePanel
            action={<S.SecondaryLink to="/marketplace/my-bounties">My bounties</S.SecondaryLink>}
            description={loadError}
            title="This bounty cannot be edited"
          />
        </S.Content>
      </S.Container>
    );
  }

  if (isEditing && !draft) {
    return (
      <S.Container className={className}>
        <S.Content>
          <StatePanel isLoading />
        </S.Content>
      </S.Container>
    );
  }

  return (
    <S.Container className={className}>
      <S.Content>
        <S.Header>
          <S.Title>{isEditing ? 'Edit draft' : 'Create a bounty'}</S.Title>
          <S.Help>
            Describe the work clearly and say exactly how you will judge it. Drafts are private until you publish.
          </S.Help>
        </S.Header>
        <Formik
          initialValues={getInitialValues(draft)}
          innerRef={formRef}
          onSubmit={handleSaveDraft}
          validationSchema={VALIDATION_SCHEMA}
        >
          {(form) => {
            const reward = Number(form.values.reward);
            const isShort = balance !== null && Number.isInteger(reward) && reward > balance;
            const skills = parseSkills(form.values.skills);

            return (
              <>
                <Form noValidate>
                  <S.Layout>
                    <S.Main>
                      <S.Panel aria-labelledby="bounty-work">
                        <S.PanelTitle id="bounty-work">The work</S.PanelTitle>
                        <S.Fields>
                          <TextField isRequired label="Title" maxLength={MARKETPLACE_LIMITS.title} name="title" />
                          <MarkdownField
                            description="Markdown is supported. HTML is not rendered."
                            isRequired
                            label="Description"
                            maxLength={MARKETPLACE_LIMITS.description}
                            name="description"
                          />
                          <MarkdownField
                            description="The checks the work must pass to be approved, one per line."
                            isRequired
                            label="Acceptance criteria"
                            maxLength={MARKETPLACE_LIMITS.acceptanceCriteria}
                            name="acceptance_criteria"
                            rows={6}
                          />
                          <MarkdownField
                            label="Additional instructions"
                            maxLength={MARKETPLACE_LIMITS.instructions}
                            name="additional_instructions"
                            rows={4}
                          />
                        </S.Fields>
                      </S.Panel>
                      <S.Panel aria-labelledby="bounty-classification">
                        <S.PanelTitle id="bounty-classification">Classification</S.PanelTitle>
                        <S.FieldGrid>
                          <TextField isRequired label="Category" name="category" type="select">
                            <option value="">Choose a category</option>
                            {Object.entries(BOUNTY_CATEGORY_LABELS).map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </TextField>
                          <TextField isRequired label="Difficulty" name="difficulty" type="select">
                            {Object.entries(BOUNTY_DIFFICULTY_LABELS).map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </TextField>
                        </S.FieldGrid>
                        <S.Fields>
                          <TextField
                            description="Separate skills with commas, up to 10."
                            label="Skills"
                            name="skills"
                            placeholder="react, typescript, django"
                          />
                          <SkillTags skills={skills} />
                        </S.Fields>
                      </S.Panel>
                      <S.Panel aria-labelledby="bounty-links">
                        <S.PanelTitle id="bounty-links">Repository</S.PanelTitle>
                        <S.Fields>
                          <TextField
                            label="Repository URL"
                            name="repository_url"
                            placeholder="https://github.com/owner/repo"
                            type="url"
                          />
                          <TextField
                            label="Issue URL"
                            name="issue_url"
                            placeholder="https://github.com/owner/repo/issues/1"
                            type="url"
                          />
                        </S.Fields>
                      </S.Panel>
                    </S.Main>
                    <S.Sidebar>
                      <S.Panel aria-labelledby="bounty-terms">
                        <S.PanelTitle id="bounty-terms">Reward and timing</S.PanelTitle>
                        <S.Fields>
                          <TextField isRequired label="Reward (TNB)" min={1} name="reward" type="number" />
                          <TextField
                            description="Between 1 hour and 90 days from now."
                            isRequired
                            label="Applications close"
                            name="application_deadline"
                            type="datetime-local"
                          />
                          <TextField
                            description="Counted from when you select a developer."
                            isRequired
                            label="Days to deliver"
                            min={1}
                            name="work_duration_days"
                            type="number"
                          />
                        </S.Fields>
                      </S.Panel>
                      {renderFunding(form.values)}
                      <S.Actions>
                        <S.PrimaryButton
                          disabled={form.isSubmitting || isConfirmingPublish || isShort}
                          onClick={() => handleReviewClick(form)}
                          type="button"
                        >
                          Review and publish
                        </S.PrimaryButton>
                        <S.SecondaryButton disabled={form.isSubmitting || isConfirmingPublish} type="submit">
                          {form.isSubmitting ? 'Saving…' : 'Save draft'}
                        </S.SecondaryButton>
                      </S.Actions>
                    </S.Sidebar>
                  </S.Layout>
                </Form>
                {isConfirmingPublish && (
                  <ActionModal
                    close={() => setIsConfirmingPublish(false)}
                    confirmDisabled={isShort}
                    confirmText={`Publish and reserve ${formatTnb(reward)}`}
                    header="Publish this bounty?"
                    message={
                      <>
                        <p>
                          Publishing moves the full {formatTnb(reward)} reward from your wallet into escrow, and the
                          bounty becomes visible to every developer.
                        </p>
                        <p>
                          It is paid when you approve the work, or refunded if you cancel before selecting a developer
                          or nobody is selected by the deadline. Once a developer is working, the reward can only be
                          refunded if they abandon the work or staff decide a dispute in your favor.
                        </p>
                      </>
                    }
                    onConfirm={handlePublishConfirm}
                  />
                )}
              </>
            );
          }}
        </Formik>
      </S.Content>
    </S.Container>
  );
};

export default BountyForm;
