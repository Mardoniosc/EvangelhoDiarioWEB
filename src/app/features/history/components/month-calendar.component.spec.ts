import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { buildMonthGrid } from '../services/history-stats';
import { MonthCalendarComponent } from './month-calendar.component';

describe('MonthCalendarComponent', () => {
  it('mostra o estado de cada dia e navega entre meses', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(MonthCalendarComponent);
    const days = buildMonthGrid('2026-12', {
      today: '2026-12-10',
      readDates: new Set(['2026-12-01']),
      cachedDates: new Set(['2026-12-10']),
      online: false,
    });
    fixture.componentRef.setInput('month', '2026-12');
    fixture.componentRef.setInput('days', days);
    fixture.componentRef.setInput('canGoNext', false);
    const previous = vi.fn();
    fixture.componentInstance.previous.subscribe(previous);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('[data-testid=month-title]')?.textContent).toContain(
      'Dezembro de 2026',
    );
    expect(el.querySelector('[data-status=read]')?.getAttribute('aria-label')).toContain(
      '1 de dezembro de 2026: leitura concluída',
    );
    expect(el.querySelector('[data-date="2026-12-10"]')?.getAttribute('aria-current')).toBe('date');
    expect(el.querySelectorAll('[data-status=unavailable]').length).toBe(8); // dias 2 a 9, offline e sem cache
    expect(el.querySelectorAll('[data-status=future]').length).toBe(21);
    expect((el.querySelector('[data-testid=month-next]') as HTMLButtonElement).disabled).toBe(true);

    (el.querySelector('[data-testid=month-prev]') as HTMLButtonElement).click();
    expect(previous).toHaveBeenCalled();
  });
});
