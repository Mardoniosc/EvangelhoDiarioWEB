import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AppError } from '../../../core/models/app-error.model';
import { apiResponse, provideClock } from '../../../../testing/test-helpers';
import { LiturgiaDiariaApiDataSource } from './liturgia-diaria-api.data-source';

describe('LiturgiaDiariaApiDataSource', () => {
  let source: LiturgiaDiariaApiDataSource;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideClock(new Date(2026, 11, 1, 9)).provider,
      ],
    });
    source = TestBed.inject(LiturgiaDiariaApiDataSource);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function expectRequest() {
    return http.expectOne((req) => req.url.startsWith('https://liturgia.up.railway.app/v2/'));
  }

  it('busca a leitura pela data e converte para o modelo interno', async () => {
    const promise = source.fetchByDate('2026-12-01');
    const req = expectRequest();
    expect(req.request.params.get('dia')).toBe('01');
    expect(req.request.params.get('mes')).toBe('12');
    expect(req.request.params.get('ano')).toBe('2026');
    req.flush(apiResponse('01/12/2026'));
    const gospel = await promise;
    expect(gospel).toMatchObject({
      id: 'liturgia-diaria-api-v2:2026-12-01',
      readingDate: '2026-12-01',
      celebration: '3ª feira da 1ª Semana do Advento',
      liturgicalSeason: 'advent',
      liturgicalColor: 'purple',
      biblicalReference: 'Lc 10,21-24',
      source: 'liturgia-diaria-api-v2',
    });
    expect(gospel.gospelText).toBe(
      '21Naquele momento, Jesus exultou no Espírito Santo. 22Tudo me foi entregue pelo meu Pai.',
    );
    expect(gospel.downloadedAt).toBe(new Date(2026, 11, 1, 9).toISOString());
  });

  it('rejeita resposta com data diferente da solicitada', async () => {
    const promise = source.fetchByDate('2026-12-01');
    expectRequest().flush(apiResponse('30/11/2026'));
    await expect(promise).rejects.toMatchObject({ kind: 'invalid-data' });
  });

  it('rejeita resposta sem Evangelho', async () => {
    const promise = source.fetchByDate('2026-12-01');
    expectRequest().flush(apiResponse('01/12/2026', { leituras: { evangelho: [] } }));
    await expect(promise).rejects.toBeInstanceOf(AppError);
  });

  it('sanitiza conteúdo HTML recebido', async () => {
    const promise = source.fetchByDate('2026-12-01');
    expectRequest().flush(
      apiResponse('01/12/2026', {
        liturgia: '<img src=x onerror=alert(1)>Advento',
        leituras: {
          evangelho: [
            {
              referencia: 'Lc 1,1',
              titulo: '<b>T</b>',
              texto: '<script>x</script>1Texto do evangelho bem longo.',
            },
          ],
        },
      }),
    );
    const gospel = await promise;
    expect(gospel.celebration).toBe('Advento');
    expect(gospel.title).toBe('T');
    expect(gospel.gospelText).not.toContain('<');
  });

  it('mantém opções alternativas do Evangelho', async () => {
    const promise = source.fetchByDate('2026-12-01');
    const base = apiResponse('01/12/2026') as { leituras: { evangelho: unknown[] } };
    expectRequest().flush({
      ...base,
      leituras: {
        evangelho: [
          ...base.leituras.evangelho,
          {
            referencia: 'Mt 5,1-12',
            titulo: 'Outra opção',
            texto: '1Vendo as multidões, Jesus subiu ao monte.',
          },
        ],
      },
    });
    const gospel = await promise;
    expect(gospel.alternatives).toHaveLength(1);
    expect(gospel.alternatives[0].biblicalReference).toBe('Mt 5,1-12');
  });

  it('converte falhas HTTP em AppError', async () => {
    const notFound = source.fetchByDate('2030-12-01');
    expectRequest().flush({ erro: 'Não encontramos' }, { status: 404, statusText: 'Not Found' });
    await expect(notFound).rejects.toMatchObject({ kind: 'http', status: 404 });

    const offline = source.fetchByDate('2026-12-01');
    expectRequest().error(new ProgressEvent('error'), { status: 0 });
    await expect(offline).rejects.toMatchObject({ kind: 'offline' });
  });

  it('baixa os próximos dias descartando itens inválidos', async () => {
    const promise = source.fetchUpcoming(3);
    const req = expectRequest();
    expect(req.request.params.get('periodo')).toBe('3');
    req.flush([apiResponse('01/12/2026'), { data: 'inválida' }, apiResponse('03/12/2026')]);
    const gospels = await promise;
    expect(gospels.map((g) => g.readingDate)).toEqual(['2026-12-01', '2026-12-03']);
  });
});
