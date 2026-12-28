import { describe, expect, it } from 'vitest';

// Documents how the installed jsdom treats native constraint validation, because
// AuthModal relies on `required`, `type="email"` and `minLength` attributes only.
function makeInput(attrs: Record<string, string>, value: string) {
  const input = document.createElement('input');
  Object.entries(attrs).forEach(([k, v]) => input.setAttribute(k, v));
  document.body.appendChild(input);
  input.focus();
  input.value = value; // the same setter React Testing Library's change events use
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return input;
}

describe('jsdom native validation (experiment)', () => {
  it.each([
    ['shorter than minLength (5 of 6)', 'abcde'],
    ['equal to minLength (6 of 6)', 'abcdef'],
    ['longer than minLength (7 of 6)', 'abcdefg'],
  ])('minLength=6, value %s: jsdom does not flag tooShort', (_label, value) => {
    const input = makeInput({ type: 'password', minLength: '6' }, value);
    expect(input.minLength).toBe(6);
    expect(input.validity.tooShort).toBe(false);
    expect(input.checkValidity()).toBe(true);
    input.remove();
  });

  it('required rejects empty and accepts non-empty values', () => {
    expect(makeInput({ required: '' }, '').checkValidity()).toBe(false);
    expect(makeInput({ required: '' }, 'x').checkValidity()).toBe(true);
  });

  it('type=email rejects malformed addresses and accepts valid ones', () => {
    expect(makeInput({ type: 'email' }, 'not-an-email').checkValidity()).toBe(false);
    expect(makeInput({ type: 'email' }, 'a@b.test').checkValidity()).toBe(true);
  });
});
