# FeastFindr Distributed Repository Map

The hybrid migration has established these independent repositories:

| Repository | URL | Status |
|---|---|---|
| Contracts | https://github.com/marshallsignaturegold-crypto/feastfindr-contracts | Published `v0.1.1`; shared schemas and compatibility boundary |
| Web | https://github.com/marshallsignaturegold-crypto/feastfindr-web | Published web/API extraction; explicit auth origins and hardened presigning |
| Mobile | https://github.com/marshallsignaturegold-crypto/feastfindr-mobile | Published Expo extraction; consumes the versioned contracts release |
| Desktop | https://github.com/marshallsignaturegold-crypto/feastfindr-desktop | Published Electron extraction; independent packaging boundary |
| Operations | https://github.com/marshallsignaturegold-crypto/feastfindr-ops | Published protected deployment and environment policy scaffolding |

This repository remains the migration source and historical umbrella. The distributed repositories are the target ownership boundaries. Database migrations and server-side credentials remain owned by the web repository. Production deployment credentials remain owned by protected operations environments.

The next required steps are to configure branch protections, install Bun in CI, replace template deployment identity, run full application checks in the target environments, and establish cross-repository contract compatibility tests before production promotion.
