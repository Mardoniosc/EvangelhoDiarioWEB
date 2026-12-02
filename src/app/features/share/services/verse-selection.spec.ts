import { GospelVerse } from '../../../core/models/gospel.model';
import { defaultRange, isInRange, sliceRange, toggleRange } from './verse-selection';

const verses: GospelVerse[] = [
  { number: 1, text: 'a'.repeat(150) },
  { number: 2, text: 'b'.repeat(150) },
  { number: 3, text: 'c'.repeat(150) },
  { number: 4, text: 'd'.repeat(150) },
];

describe('verse-selection', () => {
  it('seleciona por padrão um trecho curto, com pelo menos um versículo', () => {
    expect(defaultRange(verses)).toEqual({ start: 0, end: 1 });
    expect(defaultRange([{ number: 1, text: 'x'.repeat(900) }])).toEqual({ start: 0, end: 0 });
    expect(defaultRange([])).toEqual({ start: 0, end: -1 });
  });

  it('forma intervalos contínuos com dois toques e recomeça no terceiro', () => {
    let range = toggleRange({ start: 0, end: 1 }, 2);
    expect(range).toEqual({ start: 2, end: 2 });
    range = toggleRange(range, 0);
    expect(range).toEqual({ start: 0, end: 2 });
    expect(sliceRange(verses, range).map((v) => v.number)).toEqual([1, 2, 3]);
    expect(isInRange(range, 3)).toBe(false);
    expect(toggleRange(range, 3)).toEqual({ start: 3, end: 3 });
  });
});
