# API de atendimento do portfólio

Backend preparado para Cloudflare Workers com armazenamento temporário em KV, painel administrativo, notificações por WhatsApp Cloud API e e-mail.

## Variáveis de ambiente

Configure estes secrets no Cloudflare:

```bash
npx wrangler secret put PANEL_SECRET
npx wrangler secret put META_TOKEN
npx wrangler secret put META_PHONE_NUMBER_ID
npx wrangler secret put LEONARDO_WHATSAPP
npx wrangler secret put LEONARDO_EMAIL
```

`PANEL_SECRET` protege o painel administrativo.

`META_TOKEN` é o token da WhatsApp Cloud API da Meta.

`META_PHONE_NUMBER_ID` é o identificador do número cadastrado na API.

`LEONARDO_WHATSAPP` deve conter o número de destino com código do país e DDD, sem símbolos, por exemplo `5544999632980`.

`LEONARDO_EMAIL` é `leovalvesestevao@gmail.com`.

## Criar o banco KV

```bash
npx wrangler kv namespace create PORTFOLIO_KV
```

Substitua o `id` em `wrangler.toml` pelo ID informado pelo comando.

## Publicar

```bash
npx wrangler deploy
npx wrangler tail
```

## Conectar ao portfólio

Após publicar o Worker, informe a URL dele no painel administrativo em `https://htmlleo.github.io/portfolio-profissional/admin.html`.

Nunca coloque `META_TOKEN` no HTML ou no JavaScript do site.
