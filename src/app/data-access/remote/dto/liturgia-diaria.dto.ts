/**
 * Formato de resposta da API "Liturgia Diária" v2
 * (https://github.com/Dancrf/liturgia-diaria — docs/v2/README.md).
 * Apenas os campos utilizados pelo aplicativo são declarados, todos como
 * `unknown`: a resposta é validada antes de ser usada.
 */
export interface LiturgiaDiariaLeituraDto {
  referencia?: unknown;
  titulo?: unknown;
  texto?: unknown;
}

export interface LiturgiaDiariaDto {
  /** Data no formato dd/mm/aaaa. */
  data?: unknown;
  liturgia?: unknown;
  cor?: unknown;
  leituras?: {
    evangelho?: unknown;
  };
}
