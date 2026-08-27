# Environment Contract

All values below are supplied by the deployment platform or local developer environment. No secret values belong in Git.

| Variable | Owner | Scope | Required behavior |
|---|---|---|---|
| `NODE_ENV` | Web/ops | All | Explicitly set per environment |
| `WEBSITE_URL` | Web/ops | Web/auth | Must be an approved canonical origin |
| `APPLICATION_ID` | Auth owner | Web/mobile/desktop auth | Environment-specific application identity |
| `BETTER_AUTH_SECRET` | Security/ops | Web server | Protected secret; rotation procedure required |
| `DATABASE_URL` | Web/ops | Web server only | Never exposed to clients |
| `DATABASE_AUTH_TOKEN` | Web/ops | Web server only | Protected secret; least privilege |
| `AI_GATEWAY_BASE_URL` | Web owner | Web server | Approved outbound endpoint |
| `AI_GATEWAY_API_KEY` | Security/ops | Web server only | Protected secret; rotation required |
| `AUTUMN_SECRET_KEY` | Billing/ops | Web server only | Protected secret; never client-exposed |
| `S3_ENDPOINT` | Storage/ops | Web server | Approved storage endpoint |
| `S3_BUCKET` | Storage/ops | Web server | Environment-specific bucket |
| `S3_ACCESS_KEY_ID` | Storage/ops | Web server | Protected secret |
| `S3_SECRET_ACCESS_KEY` | Storage/ops | Web server | Protected secret |
| `VITE_RUNABLE_AUTH_ISSUER` | Auth owner | Web build/runtime | Replace template issuer with FeastFindr-approved value |
| `EXPO_PUBLIC_API_URL` | Mobile owner | Mobile build | Environment-specific API base URL; public value only |

Changes to this contract require review from the owning role and must not add secret values to templates, logs, artifacts, or client bundles.
