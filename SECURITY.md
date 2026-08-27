# Security Policy

## Reporting

Please report suspected vulnerabilities privately to the repository owner rather than opening a public issue. Include the affected component, reproduction steps, impact, and any proposed mitigation. Do not include credentials, personal data, or production secrets in a report.

## Security baseline

FeastFindr uses explicit environment configuration, protected production deployment, least-privilege automation, dependency review, secret scanning, and contract tests as migration gates. Production credentials must remain in protected environment secret stores and must never be committed to this repository.

## Current high-priority controls

Before distributed clients are promoted, the project must explicitly allowlist authentication origins, constrain and ownership-bind uploads, add authorization and IDOR tests, enable dependency automation, and establish protected CI/CD. Runtime exploitability has not been assessed by this repository change.
