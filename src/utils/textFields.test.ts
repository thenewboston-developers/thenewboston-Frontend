import {insertText, moveCaret} from './textFields';

const makeField = (value: string, start: number, end = start): HTMLTextAreaElement => {
  const field = document.createElement('textarea');
  field.value = value;
  field.setSelectionRange(start, end);
  return field;
};

describe('insertText', () => {
  it('puts the text where the cursor is', () => {
    expect(insertText(makeField('Hello world', 5), 'Hello world', '!')).toEqual({caret: 6, value: 'Hello! world'});
  });

  it('replaces the selection', () => {
    expect(insertText(makeField('Hello world', 6, 11), 'Hello world', 'you')).toEqual({caret: 9, value: 'Hello you'});
  });

  it('adds the text to the end without a field', () => {
    expect(insertText(null, 'Hello', '!')).toEqual({caret: 6, value: 'Hello!'});
  });

  it('adds the text to the end when the field does not hold the value yet', () => {
    expect(insertText(makeField('Hel', 1), 'Hello', '!')).toEqual({caret: 6, value: 'Hello!'});
  });
});

describe('moveCaret', () => {
  it('focuses the field and puts the cursor in it', async () => {
    const field = makeField('Hello world', 0);
    document.body.appendChild(field);

    moveCaret(() => field, 5);
    await Promise.resolve();

    expect(document.activeElement).toBe(field);
    expect(field.selectionStart).toBe(5);
    expect(field.selectionEnd).toBe(5);
    field.remove();
  });
});
