import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContentPageComponent } from '../components/content-page.component';

@Component({
  selector: 'app-privacy-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContentPageComponent],
  template: `
    <app-content-page heading="Política de Privacidade">
      <p>
        <strong>Resumo:</strong> não pedimos cadastro, não coletamos dados pessoais e seu histórico
        nunca sai deste aparelho.
      </p>

      <h2>Dados armazenados no seu aparelho</h2>
      <p>Ficam apenas no armazenamento local do navegador (IndexedDB e LocalStorage):</p>
      <ul>
        <li>Leituras do Evangelho baixadas, para uso offline;</li>
        <li>
          Histórico de leituras (datas, referência bíblica e horário em que você marcou como lida);
        </li>
        <li>Preferências (tema, tamanho da fonte, modelo de imagem, horário do lembrete);</li>
        <li>
          Um identificador aleatório da instalação, usado somente para evitar inscrições duplicadas
          de lembretes;
        </li>
        <li>Registro dos lembretes exibidos, para não repetir a notificação no mesmo dia.</li>
      </ul>
      <p>
        Você pode apagar tudo a qualquer momento limpando os dados do site nas configurações do
        navegador.
      </p>

      <h2>Comunicação com a internet</h2>
      <ul>
        <li>
          Para buscar as leituras, o aplicativo consulta a API Liturgia Diária informando apenas a
          <strong>data</strong>
          desejada. Como em qualquer acesso à internet, o servidor recebe o endereço IP da conexão.
        </li>
        <li>
          Fontes e arquivos do aplicativo são servidos pelo próprio site, sem serviços de terceiros.
        </li>
        <li>Não usamos cookies, rastreadores, anúncios ou ferramentas de análise.</li>
        <li>Não solicitamos sua localização.</li>
      </ul>

      <h2>Notificações</h2>
      <p>
        Os lembretes locais são gerados no próprio aparelho. Se o aplicativo estiver configurado com
        um
        <strong>servidor de lembretes (Web Push)</strong> e você ativar o lembrete, serão enviados a
        esse servidor apenas os dados técnicos necessários: o endereço da inscrição push criado pelo
        navegador (com suas chaves criptográficas), o identificador aleatório da instalação, o
        horário escolhido e o fuso horário do aparelho. O histórico de leitura nunca é enviado. Ao
        desativar o lembrete, a inscrição é removida do servidor.
      </p>

      <h2>Imagens</h2>
      <p>
        As imagens para compartilhamento são criadas no próprio aparelho. Elas só saem dele quando
        você escolhe compartilhar ou salvar.
      </p>

      <h2>Contato</h2>
      <p>
        Dúvidas sobre privacidade podem ser enviadas ao responsável pela publicação deste
        aplicativo.
      </p>
    </app-content-page>
  `,
})
export class PrivacyPage {}
