# Backend opcional de Web Push — Evangelho Diário

Envia o lembrete diário (“Está na hora de ler o Evangelho! 🙏”) por **Web Push (VAPID)** no horário e
fuso escolhidos por cada usuário. **Não é necessário** para a leitura, o histórico ou o compartilhamento.

## Uso

```bash
npm install
npm run vapid            # gera as chaves VAPID
cp .env.example .env     # preencha VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, ALLOWED_ORIGIN
npm start                # porta 8787
npm test                 # testes (node --test)
```

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| `PUT` | `/api/subscriptions/:installationId` | Corpo: `{ subscription: { endpoint, keys: { p256dh, auth } }, timezone, hour, minute }` |
| `DELETE` | `/api/subscriptions/:installationId` | Remove a inscrição |
| `GET` | `/api/vapid-public-key` | Chave pública |
| `GET` | `/api/health` | Saúde e total de inscrições |

O agendador roda a cada minuto. Ele envia uma vez por dia, no fuso do usuário, com tolerância de 30 min,
e remove inscrições expiradas (404/410). Os dados ficam em um arquivo JSON (`DATA_FILE`). Para escala,
troque o `JsonStore` por um banco de dados.

**Segurança:** nunca versione o `.env`. A chave privada VAPID fica só aqui. CORS aceita apenas as origens
em `ALLOWED_ORIGIN`. Detalhes em `../../docs/NOTIFICATIONS.md`.
