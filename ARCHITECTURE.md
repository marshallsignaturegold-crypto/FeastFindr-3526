# FeastFindr Architecture

## Approved direction

FeastFindr is moving from a tightly coupled three-package workspace toward a hybrid distributed system. Shared contracts are versioned and owned separately; implementations remain owned by their runtime application; deployment and production access are governed separately.

## Repository boundaries

| Repository | Responsibility |
|---|---|
| `feastfindr-contracts` | Versioned API/auth contracts, DTOs, validation schemas, stable errors, compatibility fixtures |
| `feastfindr-web` | Web UI, API server, Better Auth, database adapters, storage integration, web tests |
| `feastfindr-mobile` | Expo application, native UX, mobile release configuration, mobile tests |
| `feastfindr-desktop` | Electron main/preload/IPC, desktop packaging, update channel, desktop tests |
| `feastfindr-ops` | Reusable CI/CD, environment declarations, infrastructure, approvals, rollback and observability policy |

The current repository is the source of truth while migration is staged. Database, authentication, recommendations, and media processing remain inside the web application until a distinct deployment, permission, runtime, scaling, or ownership boundary is demonstrated.

## Boundary rules

The contracts package must not contain database clients, deployment secrets, UI implementation, or server-only code. The web application remains the sole owner of schema migrations and database credentials. Client applications use explicit environment-specific API URLs and published contract versions. Production deployment must occur through protected operations workflows.

## Migration stages

1. Stabilize identity, configuration, CI, branch protections, and security checks.
2. Extract and publish `@feastfindr/contracts`.
3. Move mobile to an independent repository consuming the contracts package.
4. Move desktop to an independent repository with explicit web-artifact and IPC boundaries.
5. Separate deployment operations and protected production access.
6. Split workers or media only when independent operation is proven necessary.

## Decision rule

Create a separate repository only when at least two conditions are true: distinct production deployment, materially different permissions, separate ownership, independent scaling, different runtime or release cadence, or meaningful security/compliance isolation. Otherwise use an internal package boundary.
