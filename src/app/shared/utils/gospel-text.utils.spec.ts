import {
  cleanReference,
  joinVerses,
  parseReference,
  referenceForSelection,
  sanitizePlainText,
  splitVerses,
} from './gospel-text.utils';

const LUKE =
  '21Naquele momento, Jesus exultou no Espírito Santo e disse: “Eu te louvo, Pai”. 22Tudo me foi entregue pelo meu Pai. 23Jesus voltou-se para os discípulos. 24Pois eu vos digo que muitos profetas e reis quiseram ver.';

describe('gospel-text.utils', () => {
  describe('parseReference', () => {
    it('interpreta referências simples e compostas', () => {
      expect(parseReference('Lc 10,21-24')).toEqual({
        book: 'Lc',
        chapter: 10,
        verses: [21, 22, 23, 24],
        crossChapter: false,
      });
      expect(parseReference('Mt 1, 16. 18-21. 24a')?.verses).toEqual([16, 18, 19, 20, 21, 24]);
      expect(parseReference('Mc 14, 12-16. 22-26')?.verses).toHaveLength(10);
      expect(parseReference('Lc 2, 22-40 (mais longo)')?.verses).toHaveLength(19);
      expect(parseReference('Jo 1, 1-18')?.chapter).toBe(1);
    });

    it('marca leituras que atravessam capítulos', () => {
      expect(parseReference('Ex 14, 15–15, 1')?.crossChapter).toBe(true);
    });

    it('retorna null para formatos desconhecidos', () => {
      expect(parseReference('Salmo responsorial')).toBeNull();
    });

    it('remove anotações entre parênteses', () => {
      expect(cleanReference('Mc 1,7-11 (Jesus batizado por João)')).toBe('Mc 1,7-11');
    });
  });

  describe('splitVerses', () => {
    it('separa os versículos preservando o texto exato', () => {
      const verses = splitVerses(LUKE, 'Lc 10,21-24');
      expect(verses.map((v) => v.number)).toEqual([21, 22, 23, 24]);
      expect(verses[0].text).toBe(
        'Naquele momento, Jesus exultou no Espírito Santo e disse: “Eu te louvo, Pai”.',
      );
      expect(joinVerses(verses)).toBe(LUKE.replace(/(\d{2})(?=[A-Z])/g, '').replace(/\s+/g, ' '));
    });

    it('une o trecho inicial sem número ao primeiro versículo', () => {
      const verses = splitVerses('Naquele tempo, 1disse Jesus: amai-vos. 2E partiu.', 'Jo 15,1-2');
      expect(verses[0]).toEqual({ number: 1, text: 'Naquele tempo, disse Jesus: amai-vos.' });
    });

    it('não confunde números do texto com versículos', () => {
      const verses = splitVerses('1Escolheu 12 discípulos. 2E os 12 partiram.', 'Mc 3,1-2');
      expect(verses).toHaveLength(2);
      expect(verses[0].text).toContain('12 discípulos');
    });

    it('divide por frases quando não há numeração', () => {
      const verses = splitVerses('Jesus disse. Os discípulos ouviram! E foram embora.');
      expect(verses).toHaveLength(3);
      expect(verses.every((v) => v.number === null)).toBe(true);
    });
  });

  describe('referenceForSelection', () => {
    const verses = splitVerses(LUKE, 'Lc 10,21-24');

    it('calcula a referência do trecho selecionado', () => {
      expect(referenceForSelection('Lc 10,21-24', verses, verses.slice(0, 2))).toBe('Lc 10,21-22');
      expect(referenceForSelection('Lc 10,21-24', verses, verses.slice(2, 3))).toBe('Lc 10,23');
    });

    it('usa a referência original para a leitura completa', () => {
      expect(referenceForSelection('Lc 10,21-24', verses, verses)).toBe('Lc 10,21-24');
    });
  });

  it('remove HTML e caracteres de controle', () => {
    expect(sanitizePlainText('<b>Jesus</b> disse&nbsp;:\u0007 amai-vos')).toBe(
      'Jesus disse : amai-vos',
    );
    expect(sanitizePlainText('<script>alert(1)</script>texto')).toBe('alert(1)texto');
  });
});
