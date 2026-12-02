import { LiturgicalCalendarService } from './liturgical-calendar.service';
import { parseLiturgicalColor } from './liturgical-calendar.service';
import { toIsoDate } from '../../shared/utils/date.utils';

describe('LiturgicalCalendarService', () => {
  const service = new LiturgicalCalendarService();

  it.each([
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2028, '2028-04-16'],
    [2030, '2030-04-21'],
  ])('calcula o Domingo de Páscoa de %i', (year, expected) => {
    expect(toIsoDate(LiturgicalCalendarService.easterSunday(year))).toBe(expected);
  });

  it.each([
    [2025, '2025-11-30'],
    [2026, '2026-11-29'],
    [2027, '2027-11-28'],
    [2028, '2028-12-03'],
  ])('calcula o 1º Domingo do Advento de %i', (year, expected) => {
    expect(toIsoDate(LiturgicalCalendarService.adventStart(year))).toBe(expected);
  });

  it('identifica os ciclos dominical e ferial', () => {
    expect(service.sundayCycle('2026-06-01')).toBe('A'); // ano litúrgico 2025–2026
    expect(service.sundayCycle('2026-12-01')).toBe('B'); // a partir do Advento de 2026
    expect(service.sundayCycle('2025-06-01')).toBe('C');
    expect(service.weekdayCycle('2026-06-01')).toBe('II');
    expect(service.weekdayCycle('2026-12-01')).toBe('I');
  });

  it.each([
    ['2026-12-01', 'advent', '3ª feira da 1ª Semana do Advento', 'purple'],
    ['2026-12-06', 'advent', '2º Domingo do Advento', 'purple'],
    ['2026-12-13', 'advent', '3º Domingo do Advento', 'rose'],
    ['2026-12-17', 'advent', '5ª feira da 3ª Semana do Advento', 'purple'],
    ['2026-12-25', 'christmas', 'Natal do Senhor, Solenidade', 'white'],
    ['2026-12-27', 'christmas', 'Sagrada Família de Jesus, Maria e José, Festa', 'white'],
    ['2026-12-31', 'christmas', '7º Dia na Oitava de Natal', 'white'],
    ['2027-01-03', 'christmas', 'Epifania do Senhor, Solenidade', 'white'],
    ['2027-01-05', 'christmas', '3ª feira do Tempo do Natal depois da Epifania', 'white'],
    ['2027-01-10', 'christmas', 'Batismo do Senhor, Festa', 'white'],
    ['2027-01-11', 'ordinary', '2ª feira da 1ª Semana do Tempo Comum', 'green'],
    ['2027-02-10', 'lent', 'Quarta-feira de Cinzas', 'purple'],
    ['2027-02-12', 'lent', '6ª feira depois das Cinzas', 'purple'],
    [
      '2026-04-02',
      'triduum',
      '5ª feira da Semana Santa - Missa Vespertina da Ceia do Senhor',
      'white',
    ],
    ['2026-04-05', 'easter', 'Domingo da Páscoa na Ressurreição do Senhor', 'white'],
    ['2026-04-12', 'easter', '2º Domingo da Páscoa ou Domingo da Divina Misericórdia', 'white'],
    ['2027-05-09', 'easter', 'Ascensão do Senhor, Solenidade', 'white'],
    ['2027-05-27', 'ordinary', 'Santíssimo Corpo e Sangue de Cristo, Solenidade', 'white'],
    ['2026-06-28', 'ordinary', 'Santos Pedro e Paulo Apóstolos, Solenidade', 'red'],
    ['2026-06-29', 'ordinary', '2ª feira da 13ª Semana do Tempo Comum', 'green'],
    ['2026-07-05', 'ordinary', '14º Domingo do Tempo Comum', 'green'],
    ['2026-08-16', 'ordinary', 'Assunção da Bem-aventurada Virgem Maria, Solenidade', 'white'],
    ['2026-11-01', 'ordinary', 'Todos os Santos, Solenidade', 'white'],
    ['2026-11-02', 'ordinary', 'Comemoração de Todos os Fiéis Defuntos', 'purple'],
    ['2026-11-22', 'ordinary', 'Nosso Senhor Jesus Cristo, Rei do Universo, Solenidade', 'white'],
    ['2027-03-19', 'lent', 'São José, esposo da Bem-Aventurada Virgem Maria, Solenidade', 'white'],
    ['2027-06-24', 'ordinary', 'Natividade de São João Batista, Solenidade', 'white'],
  ])('descreve %s (conferido com a fonte de leituras)', (date, season, celebration, color) => {
    const day = service.describe(date);
    expect(day.season).toBe(season);
    expect(day.celebration).toBe(celebration);
    expect(day.color).toBe(color);
  });

  it('calcula a semana do Tempo Comum após Pentecostes', () => {
    expect(service.describe('2026-05-25').week).toBe(8);
    expect(service.describe('2026-11-28').week).toBe(34);
  });

  it('transfere a Imaculada Conceição quando cai em domingo do Advento', () => {
    // 8/12/2030 é domingo → celebrada na segunda, 9/12.
    expect(service.describe('2030-12-08').celebration).toBe('2º Domingo do Advento');
    expect(service.describe('2030-12-09').celebration).toContain('Imaculada Conceição');
  });

  it('converte cores textuais da fonte', () => {
    expect(parseLiturgicalColor('Roxo')).toBe('purple');
    expect(parseLiturgicalColor(' VERDE ')).toBe('green');
    expect(parseLiturgicalColor('Rosáceo')).toBe('rose');
    expect(parseLiturgicalColor('azul')).toBeNull();
    expect(parseLiturgicalColor(null)).toBeNull();
  });
});
