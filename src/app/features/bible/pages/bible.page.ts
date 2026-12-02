import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { BIBLE_DATA_SOURCE, BibleBook } from '../../../data-access/bible/bible-data-source';

/**
 * Consulta livre da Bíblia (opcional — habilitada por environment.features.bible).
 * Não substitui o Evangelho do dia, que segue o calendário litúrgico.
 */
@Component({
  selector: 'app-bible-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="mb-6">
      <p class="eyebrow">Consulta livre</p>
      <h1 class="mt-1 font-display text-[2.2rem] leading-tight font-semibold text-ink">Bíblia</h1>
      <p class="text-sm text-muted">
        A consulta livre não substitui o Evangelho do dia, que segue o calendário litúrgico.
        Tradução: {{ source.translation }}.
      </p>
    </header>

    @if (books.hasValue()) {
      <div class="card mb-6 grid gap-3 p-4 sm:grid-cols-2">
        <label class="flex flex-col gap-1.5">
          <span class="field-label">Livro</span>
          <select
            class="min-h-12 rounded-xl border border-line bg-surface px-3"
            (change)="selectBook($any($event.target).value)"
          >
            @for (book of books.value(); track book.id) {
              <option [value]="book.id" [selected]="book.id === bookId()">{{ book.name }}</option>
            }
          </select>
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="field-label">Capítulo</span>
          <select
            class="min-h-12 rounded-xl border border-line bg-surface px-3"
            (change)="chapter.set(+$any($event.target).value)"
          >
            @for (n of chapters(); track n) {
              <option [value]="n" [selected]="n === chapter()">{{ n }}</option>
            }
          </select>
        </label>
      </div>
      @if (content.hasValue()) {
        <article class="card p-6 font-serif text-lg leading-relaxed text-ink">
          @for (verse of content.value().verses; track verse.number) {
            <sup class="mr-0.5 ml-1 font-sans text-xs font-semibold text-gold">{{
              verse.number
            }}</sup>{{ verse.text }}
          }
        </article>
      }
    } @else if (books.error()) {
      <p class="card p-6 text-ink-soft" role="alert">A base bíblica não está disponível.</p>
    }
  `,
})
export class BiblePage {
  protected readonly source = inject(BIBLE_DATA_SOURCE);
  protected readonly bookId = signal<string | null>(null);
  protected readonly chapter = signal(1);

  protected readonly books = resource({ loader: () => this.source.listBooks() });
  protected readonly book = computed<BibleBook | null>(() => {
    const list = this.books.hasValue() ? this.books.value() : [];
    return list.find((b) => b.id === this.bookId()) ?? list[0] ?? null;
  });
  protected readonly chapters = computed(() =>
    Array.from({ length: this.book()?.chapters ?? 0 }, (_, i) => i + 1),
  );
  protected readonly content = resource({
    params: () => {
      const book = this.book();
      return book ? { book, chapter: this.chapter() } : undefined;
    },
    loader: ({ params }) => this.source.getChapter(params.book, params.chapter),
  });

  protected selectBook(id: string): void {
    this.bookId.set(id);
    this.chapter.set(1);
  }
}
