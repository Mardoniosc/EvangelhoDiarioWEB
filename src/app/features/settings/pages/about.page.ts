import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { GospelService } from '../../gospel/services/gospel.service';
import { ContentPageComponent } from '../components/content-page.component';

@Component({
  selector: 'app-about-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContentPageComponent],
  template: `
    <app-content-page heading="Sobre o Evangelho Diário">
      <p>
        O <strong>Evangelho Diário</strong> ajuda você a criar o hábito de ler, todos os dias, o
        Evangelho da liturgia católica. Não exige cadastro, não exibe anúncios e guarda seus dados
        apenas neste aparelho.
      </p>
      <p>Versão {{ version }}.</p>

      <h2>Fonte das leituras</h2>
      <p>
        As leituras seguem o calendário litúrgico da Igreja no Brasil e são obtidas da
        <a
          href="https://github.com/Dancrf/liturgia-diaria"
          target="_blank"
          rel="noopener noreferrer"
          >API Liturgia Diária</a
        >, projeto aberto mantido pela comunidade. Tradução: {{ gospel.translation }}.
      </p>
      <p>
        Os textos bíblicos e litúrgicos pertencem aos seus respectivos detentores de direitos. O
        aplicativo reproduz o texto exatamente como recebido, sem alterações, e identifica a
        referência e a tradução de cada leitura.
      </p>
      <p>
        O tempo litúrgico e a cor exibidos quando a leitura não está disponível são calculados no
        próprio aparelho (Páscoa, Advento, Quaresma, Tempo Comum e as principais solenidades com as
        regras do Brasil). Memórias de santos aparecem apenas quando informadas pela fonte.
      </p>

      <h2>Funcionamento offline</h2>
      <ul>
        <li>
          O aplicativo fica salvo no aparelho após o primeiro acesso e abre mesmo sem internet.
        </li>
        <li>Ao abrir com internet, as leituras dos próximos dias são baixadas automaticamente.</li>
        <li>Leituras já abertas ou baixadas continuam disponíveis offline.</li>
        <li>Histórico, configurações e geração de imagens funcionam sem internet.</li>
        <li>
          Se a leitura de um dia nunca foi baixada, o aplicativo informa isso com clareza — nunca
          mostra a leitura de outro dia no lugar.
        </li>
      </ul>

      <h2>Lembretes</h2>
      <p>
        Os lembretes usam as notificações do navegador. Sem um servidor de notificações, eles
        funcionam apenas com o aplicativo aberto. Os detalhes estão na tela de configurações.
      </p>
    </app-content-page>
  `,
})
export class AboutPage {
  protected readonly gospel = inject(GospelService);
  protected readonly version = environment.appVersion;
}
