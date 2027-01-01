import { expect, it } from 'vitest';
import { personalColorTokens } from './personalColor';
it('uses the selected color and chooses contrasting text in both modes', () => {
  expect(personalColorTokens('#ffffff', false)['--primary-foreground']).toBe('0 0% 0%');
  expect(personalColorTokens('#000000', true)['--primary-foreground']).toBe('0 0% 100%');
  expect(personalColorTokens('#ff0000', false)['--primary']).toBe('0 100% 50%');
  expect(personalColorTokens('#ff0000', true)['--background']).toBe('0 25% 8%');
});
it('does not apply an invalid color', () => {
  expect(personalColorTokens('invalid', false)).toEqual({});
});