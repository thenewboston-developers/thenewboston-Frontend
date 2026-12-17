import {isSafeHttpsUrl, normalizeSkill, parseApiError, sendWithRequestId, splitLinks} from 'utils/marketplace';

const apiError = (status: number, data: unknown) => ({response: {data, status}});

describe('parseApiError', () => {
  it('reads the top-level list that service errors answer with', () => {
    const error = apiError(400, [{code: 'insufficient_balance', message: 'Your wallet holds 100 TNB.'}]);

    expect(parseApiError(error, 'Fallback')).toEqual({
      code: 'insufficient_balance',
      fieldErrors: {},
      message: 'Your wallet holds 100 TNB.',
      status: 400,
    });
  });

  it('reads the single message of a conflict', () => {
    const error = apiError(409, {code: 'stale_version', message: 'The bounty changed.'});

    expect(parseApiError(error, 'Fallback')).toMatchObject({code: 'stale_version', message: 'The bounty changed.'});
  });

  it('maps field errors to their fields and leads with the first one', () => {
    const error = apiError(400, {
      application_deadline: [{code: 'invalid', message: 'Choose a later time.'}],
      title: [{code: 'blank', message: 'Required.'}],
    });

    expect(parseApiError(error, 'Fallback')).toEqual({
      code: null,
      fieldErrors: {application_deadline: 'Choose a later time.', title: 'Required.'},
      message: 'Choose a later time.',
      status: 400,
    });
  });

  it('falls back when the request never got an answer', () => {
    expect(parseApiError(new Error('Network Error'), 'Try again.')).toEqual({
      code: null,
      fieldErrors: {},
      message: 'Try again.',
      status: null,
    });
  });
});

describe('sendWithRequestId', () => {
  let requestCount: number;

  beforeEach(() => {
    requestCount = 0;
    Object.defineProperty(window, 'crypto', {
      configurable: true,
      value: {
        randomUUID: () => {
          requestCount += 1;
          return `request-${requestCount}`;
        },
      },
    });
  });

  it('retries with the same request ID after a failure that may have been applied', async () => {
    const send = jest.fn().mockRejectedValueOnce(apiError(502, {})).mockRejectedValueOnce(new Error('Network Error'));
    send.mockResolvedValueOnce('done');

    await expect(sendWithRequestId('publish:1', send)).rejects.toBeDefined();
    await expect(sendWithRequestId('publish:1', send)).rejects.toBeDefined();
    await expect(sendWithRequestId('publish:1', send)).resolves.toBe('done');

    expect(send.mock.calls.map(([requestId]) => requestId)).toEqual(['request-1', 'request-1', 'request-1']);
  });

  it('uses a new request ID once the API decided the request', async () => {
    const send = jest.fn().mockRejectedValueOnce(apiError(400, [])).mockResolvedValue('done');

    await expect(sendWithRequestId('approve:1', send)).rejects.toBeDefined();
    await sendWithRequestId('approve:1', send);
    await sendWithRequestId('approve:1', send);

    expect(send.mock.calls.map(([requestId]) => requestId)).toEqual(['request-1', 'request-2', 'request-3']);
  });
});

describe('links and skills', () => {
  it('accepts only plain https links', () => {
    expect(isSafeHttpsUrl('https://github.com/owner/repo')).toBe(true);
    expect(isSafeHttpsUrl('http://github.com/owner/repo')).toBe(false);
    expect(isSafeHttpsUrl(['javascript', 'alert(1)'].join(':'))).toBe(false);
    expect(isSafeHttpsUrl('https://user:secret@example.com')).toBe(false);
  });

  it('splits links typed one per line or separated by commas', () => {
    expect(splitLinks('https://a.dev\n https://b.dev, https://c.dev ')).toEqual([
      'https://a.dev',
      'https://b.dev',
      'https://c.dev',
    ]);
  });

  it('normalizes skills the way the API stores them', () => {
    expect(normalizeSkill('  React   Native ')).toBe('react native');
  });
});
