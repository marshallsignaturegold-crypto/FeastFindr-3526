# FeastFind build

## Progress
- [x] app_init, read refs
- [x] seed images -> public/seed (149), manifest at src/api/scripts/seed-manifest.json
- [x] design.md
- [x] auth.ts + auth-schema generated + db:push (schema live)
- [x] API routes written: pins, boards, social, notifications, users, recommendations(AI), admin, upload
- [x] index.ts router composed + Better Auth handler mounted
- [x] web auth client (lib/auth.ts), api.ts bearer, main.tsx handleRedirect
- [x] styles.css palette + fonts (Fraunces + Plus Jakarta), index.html font links
- [x] theme provider + toast + avatar/button/skeleton done
- [x] seed script + run (22 users, 149 pins, 32 boards live)
- [x] session helper + auth modal (google + email/pw)
- [ ] format helpers, pin card, save modal, nav, layout, pin grid
- [ ] pages: home, search, trending, pin detail, profile, analytics, board detail, create, notifications, settings, admin
- [ ] app.tsx routes
- [ ] build + dev + deliver

## Logins
- admin@feastfind.app / password123 (admin)
- sofia@feastfind.app / password123 (creator)

## Decisions
- Avatars = initials in color-hashed circle (no external dep)
- Images self-hosted in /seed
- Categories: Featured Discounts (virtual, discount pins), Breakfast, Lunch, Dinner, Dessert, Drinks, Best Hotels
- Stripe deferred, web only
- motion@12 installed for animations
- CLI env workaround: `set -a; . /home/user/feastfind/.env; set +a; bunx ...`
