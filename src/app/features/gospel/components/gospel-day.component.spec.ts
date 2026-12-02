import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GospelResult } from '../../../core/models/gospel.model';
import { PreferencesService } from '../../../core/services/preferences.service';
import { makeGospel, provideClock, provideTestDatabase } from '../../../../testing/test-helpers';
import { GOSPEL_DATA_SOURCE } from '../../../data-access/remote/api/gospel-data-source';
import { GospelService } from '../services/gospel.service';
import { GospelDayComponent } from './gospel-day.component';

describe('GospelDayComponent', () => {
  let getGospel: Mock<GospelService['getGospel']>;

  async function render(date: string) {
    const fixture = TestBed.createComponent(GospelDayComponent);
    fixture.componentRef.setInput('date', date);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(async () => {
    getGospel = vi.fn<GospelService['getGospel']>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideTestDatabase().provider,
        provideClock(new Date(2026, 11, 1, 8)).provider,
        {
          provide: GOSPEL_DATA_SOURCE,
          useValue: {
            id: 'test-source',
            displayName: 'Teste',
            translation: 'Tradução de teste',
            fetchByDate: vi.fn(),
          },
        },
      ],
    });
    const real = TestBed.inject(GospelService);
    vi.spyOn(real, 'getGospel').mockImplementation(getGospel);
    await TestBed.inject(PreferencesService).load();
  });

  it('exibe data, celebração, referência e texto integral do Evangelho do dia', async () => {
    getGospel.mockResolvedValue({
      status: 'ok',
      origin: 'network',
      gospel: makeGospel('2026-12-01'),
    } satisfies GospelResult);
    const el: HTMLElement = (await render('2026-12-01')).nativeElement;
    expect(el.querySelector('[data-testid=reading-date]')?.textContent).toContain(
      'Terça-feira, 1 de dezembro',
    );
    expect(el.textContent).toContain('Bom dia');
    expect(el.querySelector('[data-testid=gospel-reference]')?.textContent).toContain(
      'Lc 10,21-24',
    );
    const text = el.querySelector('[data-testid=gospel-text]')?.textContent ?? '';
    for (const part of [
      'Naquele momento, Jesus exultou.',
      'Tudo me foi entregue.',
      'Pois eu vos digo.',
    ]) {
      expect(text).toContain(part);
    }
    expect(el.textContent).toContain('Tradução: Tradução de teste');
  });

  it('marca e desmarca a leitura como concluída', async () => {
    getGospel.mockResolvedValue({
      status: 'ok',
      origin: 'cache',
      gospel: makeGospel('2026-12-01'),
    } satisfies GospelResult);
    const fixture = await render('2026-12-01');
    const button = (): HTMLButtonElement =>
      fixture.nativeElement.querySelector('[data-testid=mark-read]');
    button().click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button().getAttribute('aria-pressed')).toBe('true');
    });
    expect(fixture.nativeElement.querySelector('[data-testid=read-badge]')).not.toBeNull();
    button().click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button().getAttribute('aria-pressed')).toBe('false');
    });
  });

  it('informa claramente quando a leitura do dia não está disponível', async () => {
    getGospel.mockResolvedValue({
      status: 'unavailable',
      reason: 'offline',
      message:
        'Você está sem internet e a leitura desta data ainda não foi baixada neste aparelho.',
    } satisfies GospelResult);
    const el: HTMLElement = (await render('2026-12-01')).nativeElement;
    const box = el.querySelector('[data-testid=gospel-unavailable]');
    expect(box?.textContent).toContain('Não foi possível carregar o Evangelho de hoje');
    expect(box?.textContent).toContain('3ª feira da 1ª Semana do Advento');
    expect(el.querySelector('[data-testid=gospel-text]')).toBeNull();
  });
});
