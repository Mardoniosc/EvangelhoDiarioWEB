import { Injectable } from '@angular/core';
import {
  CelebrationRank,
  LiturgicalColor,
  LiturgicalDay,
  LiturgicalSeason,
  SEASON_LABELS,
  SundayCycle,
  WeekdayCycle,
} from '../models/liturgy.model';
import {
  addDaysToDate,
  diffDates,
  makeDate,
  parseIsoDate,
  toIsoDate,
} from '../../shared/utils/date.utils';

/** Marcos móveis de um ano civil. */
export interface YearAnchors {
  easter: Date;
  ashWednesday: Date;
  palmSunday: Date;
  holyThursday: Date;
  pentecost: Date;
  epiphany: Date;
  baptism: Date;
  /** 1º Domingo do Advento deste ano civil. */
  adventStart: Date;
  /** 1º Domingo do Advento do ano civil anterior. */
  previousAdventStart: Date;
}

interface Celebration {
  name: string;
  rank: CelebrationRank;
  color: LiturgicalColor;
}

const WEEKDAY_PREFIX = [
  'Domingo',
  '2ª feira',
  '3ª feira',
  '4ª feira',
  '5ª feira',
  '6ª feira',
  'Sábado',
];

/**
 * Calendário litúrgico romano calculado localmente, com as particularidades do
 * Brasil (CNBB): Epifania, Ascensão, São Pedro e São Paulo, Assunção e Todos os
 * Santos transferidos para domingo; Corpus Christi na quinta-feira.
 *
 * Uso: identificar tempo litúrgico, cor, semana e ciclos (A/B/C, I/II) mesmo
 * offline. O nome da celebração vindo da fonte de leituras é sempre preferido;
 * memórias de santos não são calculadas aqui.
 */
@Injectable({ providedIn: 'root' })
export class LiturgicalCalendarService {
  private readonly anchorsCache = new Map<number, YearAnchors>();

  /** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
  static easterSunday(year: number): Date {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return makeDate(year, month, day);
  }

  /** 1º Domingo do Advento: quarto domingo antes do Natal. */
  static adventStart(year: number): Date {
    const christmas = makeDate(year, 12, 25);
    const dow = christmas.getDay();
    const fourthSunday = addDaysToDate(christmas, -(dow === 0 ? 7 : dow));
    return addDaysToDate(fourthSunday, -21);
  }

  /** Domingo seguinte (ou o próprio dia, se for domingo). */
  private static sundayOnOrAfter(date: Date): Date {
    const dow = date.getDay();
    return dow === 0 ? date : addDaysToDate(date, 7 - dow);
  }

  anchors(year: number): YearAnchors {
    const cached = this.anchorsCache.get(year);
    if (cached) return cached;
    const easter = LiturgicalCalendarService.easterSunday(year);
    // No Brasil, a Epifania é celebrada no domingo entre 2 e 8 de janeiro.
    const epiphany = LiturgicalCalendarService.sundayOnOrAfter(makeDate(year, 1, 2));
    // Batismo do Senhor: domingo após a Epifania; se a Epifania cair em 7 ou 8/1, segunda-feira seguinte.
    const baptism =
      epiphany.getDate() >= 7 ? addDaysToDate(epiphany, 1) : addDaysToDate(epiphany, 7);
    const anchors: YearAnchors = {
      easter,
      ashWednesday: addDaysToDate(easter, -46),
      palmSunday: addDaysToDate(easter, -7),
      holyThursday: addDaysToDate(easter, -3),
      pentecost: addDaysToDate(easter, 49),
      epiphany,
      baptism,
      adventStart: LiturgicalCalendarService.adventStart(year),
      previousAdventStart: LiturgicalCalendarService.adventStart(year - 1),
    };
    this.anchorsCache.set(year, anchors);
    return anchors;
  }

  /** Ciclo dominical: o ano litúrgico iniciado no Advento de 2025 é o Ano A. */
  sundayCycle(isoDate: string): SundayCycle {
    const year = this.liturgicalYear(isoDate);
    return (['C', 'A', 'B'] as const)[year % 3];
  }

  /** Ciclo ferial: ano par = II, ímpar = I (pelo ano em que o ano litúrgico termina). */
  weekdayCycle(isoDate: string): WeekdayCycle {
    return this.liturgicalYear(isoDate) % 2 === 0 ? 'II' : 'I';
  }

  /** Ano civil em que termina o ano litúrgico da data. */
  liturgicalYear(isoDate: string): number {
    const date = parseIsoDate(isoDate);
    const year = date.getFullYear();
    return diffDates(this.anchors(year).adventStart, date) >= 0 ? year + 1 : year;
  }

  season(isoDate: string): LiturgicalSeason {
    return this.describe(isoDate).season;
  }

  describe(isoDate: string): LiturgicalDay {
    const date = parseIsoDate(isoDate);
    const { season, week } = this.seasonAndWeek(date);
    const base = this.baseCelebration(date, season, week);
    const special = this.specialCelebration(date, season, week);
    const chosen = special ?? base;
    return {
      date: toIsoDate(date),
      season,
      seasonLabel: SEASON_LABELS[season],
      week,
      color: chosen.color,
      celebration: chosen.name,
      rank: chosen.rank,
      sundayCycle: this.sundayCycle(isoDate),
      weekdayCycle: this.weekdayCycle(isoDate),
    };
  }

  private seasonAndWeek(date: Date): { season: LiturgicalSeason; week: number | null } {
    const year = date.getFullYear();
    const a = this.anchors(year);
    const christmas = makeDate(year, 12, 25);

    if (diffDates(a.adventStart, date) >= 0 && diffDates(date, christmas) > 0) {
      return { season: 'advent', week: Math.floor(diffDates(a.adventStart, date) / 7) + 1 };
    }
    if (diffDates(christmas, date) >= 0 || diffDates(date, a.baptism) >= 0) {
      return { season: 'christmas', week: null };
    }
    if (diffDates(date, a.ashWednesday) > 0) {
      // Tempo Comum, primeira parte. Semana contada a partir do domingo de referência do Batismo.
      const refSunday = addDaysToDate(a.baptism, -a.baptism.getDay());
      return { season: 'ordinary', week: Math.floor(diffDates(refSunday, date) / 7) + 1 };
    }
    if (diffDates(date, a.holyThursday) > 0) {
      const firstSunday = addDaysToDate(a.ashWednesday, 4);
      const diff = diffDates(firstSunday, date);
      return { season: 'lent', week: diff < 0 ? 0 : Math.floor(diff / 7) + 1 };
    }
    if (diffDates(date, a.easter) > 0) {
      return { season: 'triduum', week: null };
    }
    if (diffDates(date, a.pentecost) >= 0) {
      return { season: 'easter', week: Math.floor(diffDates(a.easter, date) / 7) + 1 };
    }
    const daysToAdvent = diffDates(date, a.adventStart);
    return { season: 'ordinary', week: 34 - Math.floor((daysToAdvent - 1) / 7) };
  }

  private baseCelebration(date: Date, season: LiturgicalSeason, week: number | null): Celebration {
    const dow = date.getDay();
    const isSunday = dow === 0;
    const prefix = WEEKDAY_PREFIX[dow];
    const rank: CelebrationRank = isSunday ? 'sunday' : 'weekday';

    switch (season) {
      case 'advent': {
        const color: LiturgicalColor = isSunday && week === 3 ? 'rose' : 'purple';
        return isSunday
          ? { name: `${week}º Domingo do Advento`, rank, color }
          : { name: `${prefix} da ${week}ª Semana do Advento`, rank, color };
      }
      case 'christmas': {
        const year = date.getFullYear();
        const day = date.getDate();
        if (date.getMonth() === 11 && day > 25) {
          return { name: `${day - 24}º Dia na Oitava de Natal`, rank, color: 'white' };
        }
        const { epiphany } = this.anchors(year);
        const afterEpiphany = date.getMonth() === 0 && diffDates(epiphany, date) > 0;
        return {
          name: afterEpiphany
            ? `${prefix} do Tempo do Natal depois da Epifania`
            : `${prefix} do Tempo do Natal`,
          rank,
          color: 'white',
        };
      }
      case 'lent': {
        if (week === 0) {
          return { name: `${prefix} depois das Cinzas`, rank, color: 'purple' };
        }
        if (week === 6) {
          return isSunday
            ? { name: 'Domingo de Ramos e da Paixão do Senhor', rank, color: 'red' }
            : { name: `${prefix} da Semana Santa`, rank, color: 'purple' };
        }
        const color: LiturgicalColor = isSunday && week === 4 ? 'rose' : 'purple';
        return isSunday
          ? { name: `${week}º Domingo da Quaresma`, rank, color }
          : { name: `${prefix} da ${week}ª Semana da Quaresma`, rank, color };
      }
      case 'triduum':
        return { name: 'Tríduo Pascal', rank: 'solemnity', color: 'white' };
      case 'easter':
        if (week === 1) {
          return isSunday
            ? {
                name: 'Domingo da Páscoa na Ressurreição do Senhor',
                rank: 'solemnity',
                color: 'white',
              }
            : { name: `${prefix} da Oitava da Páscoa`, rank: 'solemnity', color: 'white' };
        }
        if (isSunday && week === 2) {
          return {
            name: '2º Domingo da Páscoa ou Domingo da Divina Misericórdia',
            rank,
            color: 'white',
          };
        }
        return isSunday
          ? { name: `${week}º Domingo da Páscoa`, rank, color: 'white' }
          : { name: `${prefix} da ${week}ª Semana da Páscoa`, rank, color: 'white' };
      case 'ordinary':
        return isSunday
          ? { name: `${week}º Domingo do Tempo Comum`, rank, color: 'green' }
          : { name: `${prefix} da ${week}ª Semana do Tempo Comum`, rank, color: 'green' };
    }
  }

  /** Solenidades e festas principais (com regras de transferência do Brasil). */
  private specialCelebration(
    date: Date,
    season: LiturgicalSeason,
    week: number | null,
  ): Celebration | null {
    const year = date.getFullYear();
    const a = this.anchors(year);
    const same = (other: Date) => diffDates(other, date) === 0;
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const isSunday = date.getDay() === 0;

    // 1. Celebrações móveis de maior precedência.
    const movable: [Date, Celebration][] = [
      [a.ashWednesday, { name: 'Quarta-feira de Cinzas', rank: 'weekday', color: 'purple' }],
      [
        a.holyThursday,
        {
          name: '5ª feira da Semana Santa - Missa Vespertina da Ceia do Senhor',
          rank: 'solemnity',
          color: 'white',
        },
      ],
      [
        addDaysToDate(a.easter, -2),
        { name: 'Sexta-feira da Paixão do Senhor', rank: 'solemnity', color: 'red' },
      ],
      [
        addDaysToDate(a.easter, -1),
        { name: 'Sábado Santo - Vigília Pascal', rank: 'solemnity', color: 'white' },
      ],
      [
        addDaysToDate(a.easter, 42),
        { name: 'Ascensão do Senhor, Solenidade', rank: 'solemnity', color: 'white' },
      ],
      [
        a.pentecost,
        { name: 'Domingo de Pentecostes, Solenidade', rank: 'solemnity', color: 'red' },
      ],
      [
        addDaysToDate(a.pentecost, 7),
        { name: 'Santíssima Trindade, Solenidade', rank: 'solemnity', color: 'white' },
      ],
      [
        addDaysToDate(a.pentecost, 11),
        {
          name: 'Santíssimo Corpo e Sangue de Cristo, Solenidade',
          rank: 'solemnity',
          color: 'white',
        },
      ],
      [
        addDaysToDate(a.pentecost, 19),
        { name: 'Sagrado Coração de Jesus, Solenidade', rank: 'solemnity', color: 'white' },
      ],
      [
        addDaysToDate(a.adventStart, -7),
        {
          name: 'Nosso Senhor Jesus Cristo, Rei do Universo, Solenidade',
          rank: 'solemnity',
          color: 'white',
        },
      ],
      [a.epiphany, { name: 'Epifania do Senhor, Solenidade', rank: 'solemnity', color: 'white' }],
      [a.baptism, { name: 'Batismo do Senhor, Festa', rank: 'feast', color: 'white' }],
    ];
    for (const [when, celebration] of movable) {
      if (same(when)) return celebration;
    }

    // Domingos e dias que não cedem lugar a festas fixas.
    const privileged =
      season === 'triduum' ||
      (season === 'easter' && week === 1) ||
      (season === 'lent' && week === 6) ||
      (isSunday && (season === 'advent' || season === 'lent' || season === 'easter'));

    // 2. Sagrada Família: domingo na oitava do Natal, ou 30/12 se não houver domingo.
    const christmasDow = makeDate(year, 12, 25).getDay();
    if (month === 12 && day > 25) {
      const holyFamily = christmasDow === 0 ? 30 : 25 + (7 - christmasDow);
      if (day === holyFamily) {
        return {
          name: 'Sagrada Família de Jesus, Maria e José, Festa',
          rank: 'feast',
          color: 'white',
        };
      }
    }

    // 3. Solenidades transferidas para o domingo (Brasil).
    const transferredToSunday: [number, number, Celebration][] = [
      [
        6,
        28,
        { name: 'Santos Pedro e Paulo Apóstolos, Solenidade', rank: 'solemnity', color: 'red' },
      ],
      [
        8,
        15,
        {
          name: 'Assunção da Bem-aventurada Virgem Maria, Solenidade',
          rank: 'solemnity',
          color: 'white',
        },
      ],
      [11, 1, { name: 'Todos os Santos, Solenidade', rank: 'solemnity', color: 'white' }],
    ];
    for (const [m, d, celebration] of transferredToSunday) {
      if (same(LiturgicalCalendarService.sundayOnOrAfter(makeDate(year, m, d)))) {
        return celebration;
      }
    }

    // 4. Solenidades fixas (com transferências quando coincidem com domingos privilegiados).
    const fixedSolemnities: [Date, Celebration][] = [
      [
        makeDate(year, 1, 1),
        { name: 'Santa Maria, Mãe de Deus, Solenidade', rank: 'solemnity', color: 'white' },
      ],
      [
        this.transferSolemnity(makeDate(year, 3, 19), a, 'joseph'),
        {
          name: 'São José, esposo da Bem-Aventurada Virgem Maria, Solenidade',
          rank: 'solemnity',
          color: 'white',
        },
      ],
      [
        this.transferSolemnity(makeDate(year, 3, 25), a, 'annunciation'),
        { name: 'Anunciação do Senhor, Solenidade', rank: 'solemnity', color: 'white' },
      ],
      [
        makeDate(year, 6, 24),
        { name: 'Natividade de São João Batista, Solenidade', rank: 'solemnity', color: 'white' },
      ],
      [
        makeDate(year, 10, 12),
        {
          name: 'Nossa Senhora da Conceição Aparecida, Solenidade',
          rank: 'solemnity',
          color: 'white',
        },
      ],
      [
        this.transferSolemnity(makeDate(year, 12, 8), a, 'immaculate'),
        {
          name: 'Imaculada Conceição da Bem-aventurada Virgem Maria, Solenidade',
          rank: 'solemnity',
          color: 'white',
        },
      ],
      [
        makeDate(year, 12, 25),
        { name: 'Natal do Senhor, Solenidade', rank: 'solemnity', color: 'white' },
      ],
    ];
    for (const [when, celebration] of fixedSolemnities) {
      if (same(when)) return celebration;
    }

    if (privileged) return null;

    // 5. Festas do Senhor que substituem domingos do Tempo Comum, e Fiéis Defuntos.
    const lordFeasts: [number, number, Celebration][] = [
      [2, 2, { name: 'Apresentação do Senhor, Festa', rank: 'feast', color: 'white' }],
      [8, 6, { name: 'Transfiguração do Senhor, Festa', rank: 'feast', color: 'white' }],
      [9, 14, { name: 'Exaltação da Santa Cruz, Festa', rank: 'feast', color: 'red' }],
      [11, 2, { name: 'Comemoração de Todos os Fiéis Defuntos', rank: 'feast', color: 'purple' }],
      [11, 9, { name: 'Dedicação da Basílica do Latrão, Festa', rank: 'feast', color: 'white' }],
    ];
    for (const [m, d, celebration] of lordFeasts) {
      if (month === m && day === d) return celebration;
    }

    if (isSunday) return null;

    // 6. Festas de santos (somente em dias de semana).
    const feasts: [number, number, string, LiturgicalColor][] = [
      [1, 25, 'Conversão de São Paulo, Apóstolo, Festa', 'white'],
      [2, 22, 'Cátedra de São Pedro, Apóstolo, Festa', 'white'],
      [4, 25, 'São Marcos, Evangelista, Festa', 'red'],
      [5, 3, 'São Filipe e São Tiago, Apóstolos, Festa', 'red'],
      [5, 14, 'São Matias, Apóstolo, Festa', 'red'],
      [5, 31, 'Visitação de Nossa Senhora, Festa', 'white'],
      [7, 3, 'São Tomé, Apóstolo, Festa', 'red'],
      [7, 25, 'São Tiago, Apóstolo, Festa', 'red'],
      [8, 10, 'São Lourenço, Diácono e Mártir, Festa', 'red'],
      [8, 24, 'São Bartolomeu, Apóstolo, Festa', 'red'],
      [9, 8, 'Natividade de Nossa Senhora, Festa', 'white'],
      [9, 21, 'São Mateus, Apóstolo e Evangelista, Festa', 'red'],
      [9, 29, 'Santos Arcanjos Miguel, Gabriel e Rafael, Festa', 'white'],
      [10, 18, 'São Lucas, Evangelista, Festa', 'red'],
      [10, 28, 'São Simão e São Judas, Apóstolos, Festa', 'red'],
      [11, 30, 'Santo André, Apóstolo, Festa', 'red'],
      [12, 26, 'Santo Estêvão, Primeiro Mártir, Festa', 'red'],
      [12, 27, 'São João, Apóstolo e Evangelista, Festa', 'white'],
      [12, 28, 'Santos Inocentes, Mártires, Festa', 'red'],
    ];
    for (const [m, d, name, color] of feasts) {
      if (month === m && day === d) return { name, rank: 'feast', color };
    }
    return null;
  }

  /** Regras de transferência para São José, Anunciação e Imaculada Conceição. */
  private transferSolemnity(
    date: Date,
    a: YearAnchors,
    kind: 'joseph' | 'annunciation' | 'immaculate',
  ): Date {
    const inHolyWeek = diffDates(a.palmSunday, date) >= 0 && diffDates(date, a.easter) >= 0;
    const inEasterOctave =
      diffDates(a.easter, date) >= 0 && diffDates(date, addDaysToDate(a.easter, 7)) >= 0;
    if (kind === 'joseph' && inHolyWeek) {
      return addDaysToDate(a.palmSunday, -1);
    }
    if (kind === 'annunciation' && (inHolyWeek || inEasterOctave)) {
      return addDaysToDate(a.easter, 8);
    }
    if (date.getDay() === 0) {
      return addDaysToDate(date, 1);
    }
    return date;
  }
}

/** Converte a cor textual da fonte ("Roxo") para o tipo interno. */
export function parseLiturgicalColor(value: string | null | undefined): LiturgicalColor | null {
  if (!value) return null;
  const normalized = value.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  const map: Record<string, LiturgicalColor> = {
    verde: 'green',
    roxo: 'purple',
    roxa: 'purple',
    violeta: 'purple',
    branco: 'white',
    branca: 'white',
    vermelho: 'red',
    vermelha: 'red',
    rosa: 'rose',
    rosaceo: 'rose',
  };
  return map[normalized] ?? null;
}
