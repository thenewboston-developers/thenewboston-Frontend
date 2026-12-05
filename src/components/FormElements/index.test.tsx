import {act, ChangeEvent} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Form, Formik} from 'formik';

import {Input, LogoInput, Textarea} from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

type Control = HTMLInputElement | HTMLTextAreaElement;
type Values = {amount: string; note: string; username: string};

let container: HTMLDivElement;
let onSubmit: jest.Mock;
let root: Root;

const control = (name: string) => container.querySelector<Control>(`[name="${name}"]`)!;

const edit = async (name: string, value: string) => {
  const element = control(name);
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event('input', {bubbles: true}));
  });
};

const render = async (onChange?: (event: ChangeEvent<Control>) => void) => {
  const initialValues: Values = {amount: '', note: '', username: ''};
  await act(async () =>
    root.render(
      <Formik initialValues={initialValues} onSubmit={onSubmit}>
        {({errors, touched}) => (
          <Form>
            <Input errors={errors} label="Username" name="username" onChange={onChange} touched={touched} />
            <Textarea errors={errors} label="Note" name="note" onChange={onChange} touched={touched} />
            <LogoInput errors={errors} label="Amount" logo="" name="amount" onChange={onChange} touched={touched} />
          </Form>
        )}
      </Formik>,
    ),
  );
};

const submit = async () => {
  await act(async () => container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true})));
  return onSubmit.mock.calls[0][0];
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  onSubmit = jest.fn();
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('keeps what is typed in the form when a field is given no change handler', async () => {
  await render();
  await edit('username', 'member');
  await edit('note', 'hello');
  await edit('amount', '25');

  expect([control('username').value, control('note').value, control('amount').value]).toEqual([
    'member',
    'hello',
    '25',
  ]);
  expect(await submit()).toEqual({amount: 25, note: 'hello', username: 'member'});
});

it('hands a change to the handler a field is given, in place of the form’s own', async () => {
  const onChange = jest.fn();
  await render(onChange);
  await edit('username', 'member');
  await edit('note', 'hello');
  await edit('amount', '25');

  expect(onChange.mock.calls.map(([event]) => event.target.name)).toEqual(['username', 'note', 'amount']);
  expect(await submit()).toEqual({amount: '', note: '', username: ''});
});
