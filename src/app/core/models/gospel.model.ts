import { LiturgicalColor, LiturgicalSeason } from './liturgy.model';

/** Uma opção de Evangelho (alguns dias trazem mais de uma, ex.: memória facultativa). */
export interface GospelPassage {
  /** Referência bíblica exatamente como informada pela fonte (ex.: "Lc 10,21-24"). */
  biblicalReference: string;
  /** Título de proclamação (ex.: "Proclamação do Evangelho de Jesus Cristo segundo Lucas"). */
  title: string;
  /** Texto integral, exatamente como recebido da fonte (inclui números de versículo). */
  text: string;
}

/** Leitura do Evangelho de um dia, como armazenada localmente (tabela `gospels`). */
export interface Gospel {
  /** Identificador estável: `${source}:${readingDate}`. */
  id: string;
  /** Data litúrgica da leitura, ISO YYYY-MM-DD. */
  readingDate: string;
  /** Nome da celebração informado pela fonte. */
  celebration: string;
  /** Tempo litúrgico (calculado localmente — a fonte não informa). */
  liturgicalSeason: LiturgicalSeason;
  /** Cor litúrgica informada pela fonte (ou calculada, se ausente). */
  liturgicalColor: LiturgicalColor | null;
  biblicalReference: string;
  title: string;
  gospelText: string;
  /** Outras opções de Evangelho para o mesmo dia, quando a fonte as fornece. */
  alternatives: GospelPassage[];
  /** Identificação da tradução utilizada. */
  translation: string;
  /** Identificador da fonte de dados (ver GospelDataSource.id). */
  source: string;
  /** Momento do download, ISO 8601. */
  downloadedAt: string;
}

/** Versículo extraído do texto para exibição e seleção de trechos. */
export interface GospelVerse {
  /** Número do versículo, ou null quando o texto não traz numeração. */
  number: number | null;
  text: string;
}

export type GospelUnavailableReason = 'offline' | 'not-found' | 'invalid-data' | 'error';

export type GospelResult =
  | { status: 'ok'; gospel: Gospel; origin: 'cache' | 'network' }
  | { status: 'unavailable'; reason: GospelUnavailableReason; message: string };
