import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { sanitizePlainText } from '../../shared/utils/gospel-text.utils';

/**
 * Preparação para a consulta livre da Bíblia (seção opcional, desativada).
 *
 * IMPORTANTE: a consulta livre NÃO substitui a leitura litúrgica do dia, que
 * vem sempre do GospelDataSource (calendário litúrgico). Ver docs/DATA-SOURCE.md.
 */
export interface BibleBook {
  id: string;
  name: string;
  testament: 'AT' | 'NT';
  chapters: number;
  /** Caminho do arquivo JSON do livro, relativo a bibleBaseUrl. */
  file: string;
}

export interface BibleVerse {
  number: number;
  text: string;
}

export interface BibleChapter {
  bookId: string;
  chapter: number;
  verses: BibleVerse[];
}

export interface BibleDataSource {
  readonly translation: string;
  listBooks(): Promise<BibleBook[]>;
  getChapter(book: BibleBook, chapter: number): Promise<BibleChapter>;
}

export const BIBLE_DATA_SOURCE = new InjectionToken<BibleDataSource>('BIBLE_DATA_SOURCE', {
  providedIn: 'root',
  factory: () => inject(JsonBibleDataSource),
});

/** Formato dos arquivos por livro do repositório biblia-db (Dancrf). */
interface BibliaDbBookDto {
  livro?: unknown;
  capitulos?: { capitulo?: unknown; versiculos?: { numero?: unknown; texto?: unknown }[] }[];
}

/**
 * Lê arquivos JSON estáticos hospedados junto ao app (ou em outra URL),
 * no formato do biblia-db + um índice `index.json` (lista de BibleBook).
 * Só deve ser habilitada com uma base cuja licença permita distribuição.
 */
@Injectable({ providedIn: 'root' })
export class JsonBibleDataSource implements BibleDataSource {
  readonly translation = 'Configurável (ver docs/DATA-SOURCE.md)';
  private readonly http = inject(HttpClient);
  private readonly base = environment.features.bibleBaseUrl;
  private readonly bookCache = new Map<string, Promise<BibliaDbBookDto>>();

  async listBooks(): Promise<BibleBook[]> {
    const raw = await firstValueFrom(this.http.get<unknown>(`${this.base}index.json`));
    if (!Array.isArray(raw)) throw new Error('Índice da Bíblia inválido.');
    return raw.filter(
      (b): b is BibleBook =>
        !!b &&
        typeof b.id === 'string' &&
        typeof b.name === 'string' &&
        (b.testament === 'AT' || b.testament === 'NT') &&
        Number.isInteger(b.chapters) &&
        typeof b.file === 'string' &&
        !b.file.includes('..'),
    );
  }

  async getChapter(book: BibleBook, chapter: number): Promise<BibleChapter> {
    let request = this.bookCache.get(book.id);
    if (!request) {
      request = firstValueFrom(this.http.get<BibliaDbBookDto>(`${this.base}${book.file}`));
      this.bookCache.set(book.id, request);
    }
    const dto = await request;
    const found = dto.capitulos?.find((c) => Number(c.capitulo) === chapter);
    if (!found) throw new Error('Capítulo não encontrado.');
    const verses = (found.versiculos ?? [])
      .filter((v) => Number.isInteger(Number(v.numero)) && typeof v.texto === 'string')
      .map((v) => ({ number: Number(v.numero), text: sanitizePlainText(v.texto as string, 5000) }));
    return { bookId: book.id, chapter, verses };
  }
}
