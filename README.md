# oauth-integration-ui

UI harness for `oauth-integration-api` BFF OAuth flow.

## Features

- Provider login buttons from `GET /api/providers`
- Session bootstrap from `GET /api/whoami`
- CSRF-aware POST calls (`/api/test/call`, `/api/logout`)
- Credentials-included API requests

## Local development

1. Install dependencies:

```bash
npm install
```

2. Configure env (optional):

```bash
cp .env.example .env
```

3. Run dev server:

```bash
npm run dev
```

## Configuration

- `VITE_API_BASE_URL`: API origin, defaults to `https://auth-api.bondbenbond.com`

## Production

Build static assets:

```bash
npm run build
```

Serve the generated `dist/` behind your web server or container.
