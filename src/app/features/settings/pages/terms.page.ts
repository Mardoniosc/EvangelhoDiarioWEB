import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContentPageComponent } from '../components/content-page.component';

@Component({
  selector: 'app-terms-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ContentPageComponent],
  template: `
    <app-content-page heading="Termos de Uso">
      <p>Ao usar o Evangelho Diário, você concorda com os termos abaixo.</p>

      <h2>Finalidade</h2>
      <p>
        O aplicativo oferece, gratuitamente, a leitura diária do Evangelho, o registro pessoal das
        leituras e a criação de imagens para compartilhamento, com finalidade devocional e não
        comercial.
      </p>

      <h2>Conteúdo bíblico e litúrgico</h2>
      <ul>
        <li>
          Os textos são reproduzidos exatamente como fornecidos pela fonte indicada em “Sobre”.
        </li>
        <li>
          Os direitos sobre as traduções bíblicas e os textos litúrgicos pertencem aos seus
          detentores.
        </li>
        <li>
          Ao compartilhar imagens, mantenha a referência bíblica e não altere o texto. Não utilize
          as imagens para fins comerciais.
        </li>
        <li>
          Fazemos o possível para exibir a leitura correta de cada dia, mas a fonte oficial da
          liturgia é o Lecionário aprovado pela Igreja. Em caso de divergência, prevalece a fonte
          oficial.
        </li>
      </ul>

      <h2>Disponibilidade</h2>
      <p>
        A busca de novas leituras depende de um serviço externo, que pode ficar indisponível. Os
        lembretes dependem das permissões e das limitações do navegador e do sistema operacional;
        não há garantia de entrega.
      </p>

      <h2>Seus dados</h2>
      <p>
        Seus dados ficam neste aparelho, conforme a Política de Privacidade. Você é responsável por
        mantê-los (por exemplo, não limpando os dados do site).
      </p>

      <h2>Alterações</h2>
      <p>Estes termos podem ser atualizados com novas versões do aplicativo.</p>
    </app-content-page>
  `,
})
export class TermsPage {}
