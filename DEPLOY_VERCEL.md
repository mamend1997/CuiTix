# Deploy CuiTix to Vercel with TiDB

The app already uses Prisma's MySQL provider, which is compatible with TiDB's MySQL protocol. The cPanel-only standalone output is disabled automatically on Vercel; cPanel builds continue to use standalone output.

## Vercel setup

1. Import this GitHub repository into Vercel and keep the Next.js framework preset and `npm run build` build command.
2. In TiDB Cloud, create a database and database user. Use the connection string supplied by TiDB Cloud, including its required TLS settings. Do not use `127.0.0.1`; Vercel needs a publicly reachable TiDB endpoint.
3. Add these variables in Vercel Project Settings > Environment Variables. Set them for Production, and for Preview/Development if those environments should use TiDB too:

```text
DATABASE_URL=<TiDB Cloud MySQL connection string>
NEXTAUTH_SECRET=<a new, strong random secret>
NEXTAUTH_URL=https://your-domain
SITE_URL=https://your-domain
NEXT_PUBLIC_SITE_URL=https://your-domain
R2_ACCOUNT_ID=<Cloudflare account ID>
R2_ACCESS_KEY_ID=<R2 access key ID>
R2_SECRET_ACCESS_KEY=<R2 secret access key>
R2_BUCKET_NAME=<R2 bucket name>
```

Use the exact hostname, port, username, database name, and TLS options shown by TiDB Cloud. Prisma connection options such as `connection_limit=1&pool_timeout=10` may be appended to the query string if needed; preserve any TiDB-required TLS parameters. Never commit the connection string or paste it into chat.

## Sync the schema

Before using the production site, apply the current Prisma schema to the TiDB database from a trusted terminal with `DATABASE_URL` set to the TiDB connection string:

```bash
npx prisma db push
```

Back up a database with existing data before applying schema changes. To initialize a new database, run the seed once from a trusted terminal and set `ADMIN_INITIAL_PASSWORD` and `EO_INITIAL_PASSWORD` to strong, unique values first. Do not rely on demo passwords in production.

## Image uploads

Uploads use Cloudflare R2 when all four `R2_*` variables above are configured. Create an R2 bucket, then create an R2 API token with Object Read & Write permissions scoped to that bucket. Use the account ID from the Cloudflare dashboard and the S3 credentials generated for that token. Keep the bucket private; images are served through the app's `/api/uploads/...` route, so no public bucket or CORS configuration is needed. Add the values in Vercel Project Settings > Environment Variables for each environment and redeploy.

If R2 is not configured, the app uses local disk. Vercel's function filesystem is ephemeral, so `UPLOADS_DIR=/tmp/...` is not persistent and is not suitable for production. Existing local uploads are not copied automatically to R2; upload them to the bucket using their existing filenames if they need to be retained. TiDB stores event data, not image files.

Keep the cPanel GitHub Actions secrets and workflow separate. The workflow continues to build the standalone package for Passenger.