import { couper } from './couper.js';

describe('couper', () => {
  it('garde un texte qui tient dans la limite, exactement compris', () => {
    expect(couper('Le train', 8)).toBe('Le train');
    expect(couper('', 8)).toBe('');
  });

  it.each([
    [7, 'Le'],
    [8, 'Le train'],
    [9, 'Le train'],
    [14, 'Le train'],
    [15, 'Le train quitte'],
  ])('ne coupe pas un mot (limite %i)', (max, attendu) => {
    expect(couper('Le train quitte la gare', max)).toBe(attendu);
  });

  it('coupe un mot plus long que la limite entre deux caractères', () => {
    expect(couper('anticonstitutionnellement', 4)).toBe('anti');
  });

  it.each([
    ['emoji simple', 'ab😀cd', 3, 'ab'],
    ['emoji simple, entier', 'ab😀cd', 4, 'ab😀'],
    ['famille, un seul emoji de 8 unités', 'ab👨‍👩‍👧cd', 9, 'ab'],
    ['famille, entière', 'ab👨‍👩‍👧cd', 10, 'ab👨‍👩‍👧'],
    ['e et son accent séparé', 'abe\u0301cd', 3, 'ab'],
    ['e et son accent séparé, entiers', 'abe\u0301cd', 4, 'abe\u0301'],
    ['rien ne tient', '😀😀', 1, ''],
  ])('ne coupe pas un caractère : %s', (_, texte, max, attendu) => {
    expect(couper(texte, max)).toBe(attendu);
  });
});
