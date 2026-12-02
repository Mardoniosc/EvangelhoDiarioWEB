# Privacidade e segurança

Versão para usuários: tela **Configurações → Política de privacidade** (`/configuracoes/privacidade`).

## Princípios

- Sem cadastro, login, cookies, anúncios, rastreadores ou ferramentas de análise.
- Sem localização, câmera, microfone ou outras permissões além de **notificações** (solicitada apenas
  quando o usuário ativa o lembrete, por um gesto dele).
- O histórico de leitura **nunca sai do aparelho**.

## Dados armazenados localmente (IndexedDB / LocalStorage)

| Dado | Finalidade |
| --- | --- |
| Leituras baixadas | Uso offline |
| Histórico (data, referência, horário da marcação) | Sequência e calendário |
| Preferências (tema, fonte, modelo de imagem, horário do lembrete) | Personalização |
| `installationId` (UUID aleatório) | Evitar inscrições push duplicadas (Modo B) |
| Registro de lembretes exibidos | No máximo um lembrete por dia |
| Tema e aviso de instalação dispensado (LocalStorage) | Evitar “piscar” o tema; não repetir o aviso |

Apagar os dados do site no navegador remove tudo.

## Dados enviados pela rede

| Para | O quê | Quando |
| --- | --- | --- |
| API de leituras | Apenas a **data** (dia, mês, ano) ou o período (próximos 7 dias) | Ao abrir/navegar com internet |
| Backend de push (somente Modo B, se configurado e ativado pelo usuário) | Endpoint e chaves da inscrição push, `installationId`, horário e fuso horário | Ao ativar, mudar horário ou renovar a inscrição; removidos ao desativar |

Como em qualquer acesso à internet, os servidores recebem o endereço IP da conexão. As fontes tipográficas
e demais arquivos são servidos pelo próprio site.

## Medidas de segurança

- **Content Security Policy** restritiva (`deploy/security-headers.json`): apenas scripts do próprio site;
  `connect-src` limitado ao site, à API de leituras e (se houver) ao backend de push; `object-src 'none'`;
  `frame-ancestors 'none'`. O `theme-init.js` é arquivo externo justamente para não exigir `unsafe-inline`
  em scripts. Testes E2E verificam a ausência de violações.
- Demais cabeçalhos: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (nega geolocalização,
  câmera, microfone, pagamento, USB), `X-Frame-Options`, HSTS.
- Conteúdo externo tratado como não confiável: validação de tipos e da data, remoção de HTML e caracteres
  de controle, limites de tamanho; exibição por interpolação (sem `innerHTML`).
- Requisições a terceiros sem cookies/credenciais (`httpDefaultsInterceptor`).
- **Sem segredos no frontend:** apenas a chave VAPID **pública**; o build recusa variáveis `PRIVATE`/`SECRET`.
  `.env` não é versionado (há `.env.example`).
- Backend de push: CORS restrito às origens configuradas, validação de corpo e de `id`, limite de 8 KB por
  requisição, remoção de inscrições expiradas, armazenamento apenas do mínimo necessário.
- HTTPS obrigatório em produção.
