import {
  addDays,
  addMonths,
  brDateToIso,
  diffInDays,
  formatMonthYear,
  formatWeekdayDayMonth,
  greetingFor,
  isIsoDate,
} from './date.utils';

describe('date.utils', () => {
  it('valida datas ISO', () => {
    expect(isIsoDate('2026-12-01')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('01/12/2026')).toBe(false);
    expect(isIsoDate(null)).toBe(false);
  });

  it('soma dias atravessando meses, anos e horário de verão', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2018-11-03', 1)).toBe('2018-11-04'); // início do horário de verão no Brasil
    expect(diffInDays('2026-12-01', '2027-01-01')).toBe(31);
  });

  it('navega entre meses', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });

  it('converte datas no formato brasileiro', () => {
    expect(brDateToIso('01/12/2026')).toBe('2026-12-01');
    expect(brDateToIso('31/02/2026')).toBeNull();
  });

  it('formata em português do Brasil', () => {
    expect(formatWeekdayDayMonth('2026-12-01')).toBe('Terça-feira, 1 de dezembro');
    expect(formatMonthYear('2026-12')).toBe('Dezembro de 2026');
  });

  it('saúda conforme o horário', () => {
    expect(greetingFor(new Date(2026, 11, 1, 8))).toBe('Bom dia');
    expect(greetingFor(new Date(2026, 11, 1, 14))).toBe('Boa tarde');
    expect(greetingFor(new Date(2026, 11, 1, 21))).toBe('Boa noite');
  });
});
