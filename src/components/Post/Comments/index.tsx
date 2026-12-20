import {KeyboardEvent, useEffect, useMemo, useRef, useState} from 'react';
import {shallowEqual, useDispatch, useSelector} from 'react-redux';
import {mdiSend} from '@mdi/js';
import MdiIcon from '@mdi/react';
import {Form, Formik, FormikHelpers} from 'formik';

import EmojiPicker from 'components/EmojiPicker';
import Loader from 'components/Loader';
import MentionTextarea from 'components/MentionTextarea';
import {createComment} from 'dispatchers/comments';
import {useIsAuthenticated, useRequireAuthentication, useToggle} from 'hooks';
import CurrencySelectModal from 'modals/CurrencySelectModal';
import {getCommentsOfPost, getManager} from 'selectors/state';
import {AppDispatch, RootState, SFC, UserReadSerializer} from 'types';
import {analyticsTarget} from 'utils/analyticsAttributes';
import {displayErrorToast} from 'utils/toasts';
import yup from 'utils/yup';

import Comment from './Comment';
import * as S from './Styles';

export interface CommentsRequest {
  action: 'comment' | 'tip';
}

export interface CommentsProps {
  highlightedCommentId?: number | null;
  isPostOwner: boolean;
  postId: number;
  // What the reader opened the comments for. A new object asks for it again.
  request?: CommentsRequest | null;
}

const COMMENTS_PER_PAGE = 4;

const Comments: SFC<CommentsProps> = ({className, highlightedCommentId, isPostOwner, postId, request}) => {
  const comments = useSelector((state: RootState) => getCommentsOfPost(state, postId), shallowEqual);
  const [currencySelectModalIsOpen, toggleCurrencySelectModal] = useToggle(false);
  const [earlierCount, setEarlierCount] = useState(() => Math.max(0, comments.length - COMMENTS_PER_PAGE));
  const [mentionedUsers, setMentionedUsers] = useState<UserReadSerializer[]>([]);
  const dispatch = useDispatch<AppDispatch>();
  const isAuthenticated = useIsAuthenticated();
  const canTip = isAuthenticated && !isPostOwner;
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const highlightedIndex = comments.findIndex(({id}) => id === highlightedCommentId);
  // The latest comments are on display, along with everything from the one a notification points to
  const hiddenCount = Math.min(earlierCount, comments.length, highlightedIndex < 0 ? Infinity : highlightedIndex);
  const manager = useSelector(getManager);
  const requireAuthentication = useRequireAuthentication();

  const initialValues = {
    content: '',
    price_amount: '',
  };

  type FormValues = typeof initialValues;

  const validationSchema = useMemo(() => {
    return yup.object().shape({
      content: yup.string().required('Content is required'),
    });
  }, []);

  useEffect(() => {
    if (request?.action === 'comment') fieldRef.current?.focus();
    if (request?.action === 'tip') toggleCurrencySelectModal(true);
  }, [request, toggleCurrencySelectModal]);

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>, submit: () => void) => {
    // The mention picker gets first use of Enter to complete a username
    if (event.target !== fieldRef.current || event.defaultPrevented || event.key !== 'Enter') return;
    if (event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat) submit();
  };

  const handleSubmit = async (values: FormValues, {resetForm}: FormikHelpers<FormValues>): Promise<void> => {
    try {
      let price_amount = canTip && values.price_amount !== '' ? parseInt(values.price_amount, 10) : null;
      let price_currency = manager.activeCommentCurrency?.id || null;

      if (price_amount && !price_currency) {
        displayErrorToast('Please select a currency for the amount');
        return;
      }

      if (!price_amount || !price_currency) {
        price_amount = null;
        price_currency = null;
      }

      const requestData = {
        ...values,
        mentioned_user_ids: mentionedUsers.map((u) => u.id),
        post: postId,
        price_amount,
        price_currency,
      };
      await dispatch(createComment(requestData));
      resetForm();
      setMentionedUsers([]);
    } catch (error) {
      const errorData = (error as {response?: {data?: unknown}}).response?.data;
      const errorText = JSON.stringify(errorData || '').toLowerCase();

      if (errorText.includes('insufficient funds')) {
        const tipCurrencyTicker = manager.activeCommentCurrency?.ticker;
        displayErrorToast(
          tipCurrencyTicker
            ? `You don't have enough ${tipCurrencyTicker} to send this tip amount`
            : "You don't have enough funds to send this tip amount",
        );
        return;
      }

      displayErrorToast('Error submitting the comment');
    }
  };

  const handleTipCurrencyButtonClick = () => {
    toggleCurrencySelectModal();
  };

  const renderComments = () => {
    return comments
      .slice(hiddenCount)
      .map((comment, index) => (
        <Comment
          comment={comment}
          isFirst={index === 0}
          isHighlighted={comment.id === highlightedCommentId}
          key={comment.id}
        />
      ));
  };

  const renderTipCurrencyControl = (errors: {[field: string]: string}, touched: {[field: string]: boolean}) => {
    if (!manager.activeCommentCurrency) {
      return (
        <S.TipCurrencyButton onClick={handleTipCurrencyButtonClick} type="button">
          Tip Currency
        </S.TipCurrencyButton>
      );
    }

    return (
      <S.PriceAmountInputContainer>
        <S.IconContainer aria-label="Change tip currency" onClick={handleTipCurrencyButtonClick} type="button">
          <S.Image alt={`${manager.activeCommentCurrency.ticker} logo`} src={manager.activeCommentCurrency.logo} />
        </S.IconContainer>
        <S.PriceAmountInput errors={errors} name="price_amount" placeholder="Amount" touched={touched} type="number" />
      </S.PriceAmountInputContainer>
    );
  };

  const renderComposer = () => {
    // Signed-out visitors can read the comments. The stand-in keeps the look of the field and asks them to sign in.
    if (!isAuthenticated) {
      return (
        <S.GuestComposer onClick={() => requireAuthentication('comment on this post')} type="button">
          Add a comment...
        </S.GuestComposer>
      );
    }

    return (
      <Formik
        initialValues={initialValues}
        onSubmit={handleSubmit}
        validateOnMount={false}
        validationSchema={validationSchema}
      >
        {({dirty, errors, isSubmitting, isValid, touched, values, setFieldValue, submitForm}) => (
          <Form onKeyDown={(event) => handleKeyDown(event, () => !isSubmitting && submitForm())}>
            <S.CommentForm>
              <S.MentionTextareaWrapper>
                <MentionTextarea
                  errors={errors}
                  label=""
                  name="content"
                  onChange={(e) => setFieldValue('content', e.target.value)}
                  onMentionedUsersChange={setMentionedUsers}
                  placeholder="Add a comment..."
                  textareaRef={fieldRef}
                  touched={touched}
                  value={values.content}
                />
              </S.MentionTextareaWrapper>
              <S.ControlsWrapper>
                <EmojiPicker field="content" setFieldValue={setFieldValue} value={values.content} />
                {canTip && renderTipCurrencyControl(errors, touched)}
                <S.SendButton
                  aria-label="Post comment"
                  disabled={!dirty || isSubmitting || !isValid}
                  title="Post comment (Enter). Shift+Enter for a new line."
                  type="submit"
                >
                  {isSubmitting ? <Loader size={12} /> : <MdiIcon path={mdiSend} size="18px" />}
                </S.SendButton>
              </S.ControlsWrapper>
            </S.CommentForm>
          </Form>
        )}
      </Formik>
    );
  };

  return (
    <>
      <S.Container className={className}>
        {hiddenCount > 0 && (
          <S.EarlierButton
            {...analyticsTarget('earlier_comments')}
            onClick={() => setEarlierCount(Math.max(0, hiddenCount - COMMENTS_PER_PAGE))}
            type="button"
          >
            View {hiddenCount === 1 ? '1 earlier comment' : `${hiddenCount.toLocaleString()} earlier comments`}
          </S.EarlierButton>
        )}
        {renderComments()}
        <S.Composer $isAlone={!comments.length}>{renderComposer()}</S.Composer>
      </S.Container>
      {canTip && currencySelectModalIsOpen ? (
        <CurrencySelectModal close={() => toggleCurrencySelectModal(false)} />
      ) : null}
    </>
  );
};

export default Comments;
