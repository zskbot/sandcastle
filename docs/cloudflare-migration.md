# Cloudflare Workers migration

## Deployment boundary

The migration is developed only on `cloudflare/staging`. Do not merge to `main`, deploy a production Worker, change DNS, or alter secrets/database resources as part of this work.

## Runtime compatibility

Sandcastle currently depends on Vercel's Linux VM runtime for terminals, file operations, snapshots, warm pools, and desktop processes. Cloudflare Workers does not provide that Linux VM/PTY execution environment. The UI and workspace metadata remain in place, but VM-backed operations must not pretend to succeed.

The staging API now returns HTTP 503 with `code: "SANDBOX_DISABLED"` for VM-backed operations after authentication/ownership checks. It does not create workspace rows, mutate workspace status, or contact Vercel Sandbox. File proxy operations use the same explicit disabled response.

## Migration work remaining

1. Run `npx vinext check` and review its report against the app's actual Next.js 16 APIs.
2. Add vinext/Vite and `cloudflare.config.ts` non-destructively; keep the existing Next.js scripts until the Workers build passes.
3. Replace Vercel Firewall with Cloudflare Rate Limiting bindings. The Cloudflare API is approximate and location-local; it is not a globally strict quota.
4. Move session signing/verification to Web Crypto and validate an explicit token expiry.
5. Verify Neon Serverless + Drizzle in the Workers runtime without changing the schema or running migrations.
6. Run Worker build, local preview smoke tests, and staging HTTP tests before considering any deployment.

## Known blockers

- Linux VM, PTY, Xpra, and code-server execution cannot be moved into a standard Worker. A separate runtime service is required to re-enable those features.
- vinext is beta. A successful compatibility scan is necessary but is not a substitute for build and route-level tests.
- `vercel.json` cron definitions are not automatically interpreted by vinext. Equivalent Workers Cron Triggers must be reviewed separately.
