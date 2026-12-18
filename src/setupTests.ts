// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// jsdom's stylesheet reader is older than container queries. It rejects every rule that uses one and reports it on the
// console, although the styles work in the browsers. Anything else still reaches the console.
/* eslint-disable no-console */
const reportError = console.error;
console.error = (...messages: unknown[]) => {
  if (!String(messages[0]).includes('Could not parse CSS stylesheet')) reportError(...messages);
};
/* eslint-enable no-console */
