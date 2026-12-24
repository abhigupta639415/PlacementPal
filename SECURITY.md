# Security policy

## Reporting a problem

Please **don't open a public issue** for security problems. Report them privately through
[GitHub security advisories](https://github.com/abhigupta639415/PlacementPal/security/advisories/new).
You'll get a reply within a week.

Helpful details: what an attacker could do, steps to reproduce, and which version or commit you tested.

## How PlacementPal protects data

- **Passwords are hashed** with bcrypt (never stored or logged in plain text) and never sent back to the client.
- **Sessions are a signed, httpOnly cookie** (JWT), so client-side JavaScript can't read or steal it, and login
  is rate-limited to 20 attempts per 15 minutes per IP.
- **Every application and practice log is scoped to its owner.** The API checks `userId` on every read, write
  and delete — one person can never read or change another person's data, even by guessing an id.
- **Every request body is validated** with Zod on the server; unknown stages, sources or malformed dates are rejected.
- **Standard hardening**: Helmet security headers with a Content Security Policy and JSON body size limits.

## Known limits

- There's no email verification or password reset flow yet — if you forget your password, there's no account
  recovery. Use a password manager.
- The CTC/in-hand calculator estimates tax under the new regime for FY 2026-27; it's a planning aid, not advice.

## Supported versions

Only the latest version on `main` (deployed at the live demo link in the README) gets security fixes.
