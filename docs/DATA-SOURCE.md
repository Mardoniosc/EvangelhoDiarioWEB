# Fonte dos dados bíblicos e calendário litúrgico

## Resumo da decisão

| Necessidade | Solução adotada | Situação de direitos |
| --- | --- | --- |
| Evangelho do dia (calendário litúrgico do Brasil) | **API Liturgia Diária v2** — `https://liturgia.up.railway.app/v2/` ([código aberto](https://github.com/Dancrf/liturgia-diaria)) | Textos do Lecionário/tradução da **CNBB**: protegidos por direitos autorais. Ver “Direitos autorais”. |
| Tempo litúrgico, cor, semana, ciclos A/B/C e I/II | **Cálculo local** (`LiturgicalCalendarService`) | Algoritmo próprio — sem restrições. |
| Bíblia completa (consulta livre) | **Preparada, desativada** (`BibleDataSource`) | Base avaliada (biblia-db) **sem licença**; ver abaixo. |

## Fontes avaliadas (pesquisa realizada em 01/12/2026)

1. **API Liturgia Diária (Dancrf/liturgia-diaria)** — documentada (`docs/v2/README.md` do repositório), JSON
   com `data`, `liturgia`, `cor` e `leituras.evangelho[]` (referência, título, texto integral), consulta por
   data (`?dia=&mes=&ano=`) e por período (`?periodo=1..7`, a partir de hoje). CORS liberado (`*`).
   Segue o calendário da CNBB (27 datas consultadas na fonte: Advento, Natal, Epifania e Ascensão transferidas para
   domingo, Pedro e Paulo, Assunção e Todos os Santos transferidos, Corpus Christi na quinta etc.).
   Datas sem leitura publicada retornam **HTTP 404**. **Não há licença declarada** no repositório.
2. **Vatican News (Palavra do Dia)** — página HTML, sem API/JSON. Exigiria *scraping*: **descartado**.
3. **Evangelizo (feed.evangelizo.org)** — feed usado por terceiros, mas **termos de uso não localizados**
   e conteúdo com “© Evangelizo.org”: **descartado**.
4. **Catholic Readings API** — em inglês, sem português: **descartado**.
5. **Sites da CNBB e apps** — sem API pública documentada: **descartado**.

Nenhum *endpoint* foi inventado e nenhum *scraping* foi implementado.

## Direitos autorais — leia antes de publicar

- O texto do Lecionário e a tradução bíblica usada na liturgia no Brasil são de titularidade da **CNBB /
  Edições CNBB**. A API Liturgia Diária apenas os disponibiliza; **ela não concede licença** sobre o
  conteúdo.
- O aplicativo **não embute leituras** no código (há só duas citações curtas na interface: Sl 119(118),105 no
  menu lateral e Lc 10,23 na amostra de fonte): busca em tempo de execução, armazena apenas no
  aparelho do usuário (cache offline), reproduz o texto sem alterações e identifica fonte e tradução.
- **Uso pessoal/devocional e não comercial** é o cenário em que este modelo é comumente praticado, mas **isso
  não equivale a autorização**. Para **publicação ampla ou qualquer uso comercial**, obtenha autorização
  escrita da CNBB (Edições CNBB) ou troque a fonte por uma licenciada — basta implementar `GospelDataSource`
  (ver abaixo).
- O critério de aceite “fonte bíblica autorizada” **depende dessa autorização**, que está fora do alcance
  técnico deste projeto.

## Arquitetura desacoplada

```
GospelDataSource (interface) ──► LiturgiaDiariaApiDataSource   (fonte atual)
        ▲                     └─► (sua fonte licenciada)        (substituível)
        │ GOSPEL_DATA_SOURCE (InjectionToken, app.config.ts)
GospelRepository ── cache primeiro ──► GospelLocalRepository (IndexedDB/Dexie)
        ▲
GospelService (fachada usada pelas telas) ◄── LiturgicalCalendarService (cálculo local)
        ▲
GospelCacheService (download antecipado de 7 dias + limpeza de leituras antigas)
```

Para trocar a fonte: crie uma classe que implemente `GospelDataSource` (`id`, `displayName`, `translation`,
`fetchByDate`, opcionalmente `fetchUpcoming`) e altere o provider em `src/app/app.config.ts`:

```ts
{ provide: GOSPEL_DATA_SOURCE, useExisting: MinhaFonteLicenciada }
```

A URL da API atual também pode ser alterada por `ED_GOSPEL_API_URL` no `.env` (ex.: um proxy próprio).

## Validação e segurança dos dados recebidos

`LiturgiaDiariaApiDataSource.toGospel()`:

- trata a resposta como `unknown` e valida cada campo;
- **exige que a data devolvida seja exatamente a data solicitada** — caso contrário, rejeita;
- exige referência (≥ 3 caracteres) e texto (≥ 20 caracteres); itens inválidos são descartados;
- remove HTML e caracteres de controle (`sanitizePlainText`) e limita tamanhos;
- o texto é exibido por interpolação do Angular (escapada), nunca por `innerHTML`.

O `GospelRepository` repete a checagem de data: **nunca uma leitura de outro dia é exibida como a do dia**.
Se não houver leitura (offline sem cache, 404, erro), a tela informa claramente e mostra apenas o dia
litúrgico calculado localmente, identificado como tal.

## Calendário litúrgico local

`LiturgicalCalendarService` calcula: Páscoa (algoritmo de Meeus/Jones/Butcher), 1º Domingo do Advento,
Epifania (domingo entre 2 e 8/1), Batismo do Senhor, Cinzas, Semana Santa, Tríduo, Pentecostes, semanas do
Tempo Comum (antes e depois de Pentecostes), ciclos dominical (A/B/C) e ferial (I/II), cores e as principais
solenidades e festas com as transferências usadas no Brasil. Memórias de santos **não** são calculadas — o
nome da celebração da fonte é sempre preferido. Os testes cobrem 27 datas:
26 foram consultadas na fonte e 13/12/2026 segue a regra do calendário. O nome calculado difere do da fonte
no Natal e em São José. A transferência da Imaculada Conceição em domingo do Advento não foi conferida com o
calendário do Brasil.

## Base bíblica completa (biblia-db)

Repositório avaliado: <https://github.com/Dancrf/biblia-db>

- **Conteúdo:** tradução do Pe. Manuel de Matos Soares (edição de 1956), em JSON: `biblia.json` (7,7 MB) e um
  arquivo por livro em `antigotestamento/` e `novotestamento/`, no formato
  `{ livro, capitulos: [{ capitulo, versiculos: [{ numero, texto }] }] }`, além de `listalivros.json`.
- **Licença:** o repositório **não declara licença** (sem arquivo LICENSE) — sem licença, não há permissão de
  redistribuição.
- **Direito autoral da tradução:** o tradutor faleceu em 1957. Pela Lei 9.610/98 (art. 41), a proteção dura
  70 anos contados de 1º de janeiro do ano seguinte ao falecimento — **domínio público previsto a partir de
  01/01/2028** (verificar também eventuais direitos de editoras sobre a edição específica).
- **Decisão:** a base **não foi embutida**. Foi preparada a estrutura: `BibleDataSource` +
  `JsonBibleDataSource` (lê o formato acima mais um `index.json` com a lista de livros), a página
  `features/bible` e a rota `/biblia`, ativadas por `environment.features.bible` (hoje `false`).
- A consulta livre **não substitui** a leitura litúrgica do dia.

Para ativar quando houver base com licença adequada: hospede os JSON (ex.: em `public/biblia/`), gere
`index.json` (`[{ id, name, testament: 'AT'|'NT', chapters, file }]`), defina `features.bible = true` e
`bibleBaseUrl` no environment. Para uso offline, inclua os arquivos num `assetGroup` do `ngsw-config.json`.
