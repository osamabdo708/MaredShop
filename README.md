# Qaf Perfum storefront

Next.js storefront for the `qaf-perfum` store. All content comes from the
Mared storefront API.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `https://appback.mared.site/functions/v1/storefront` | Storefront API |
| `NEXT_PUBLIC_STORE_SLUG` | `qaf-perfum` | Which store to show |
| `NEXT_PUBLIC_SITE_URL` | `https://qaf-perfum.shop` | Public domain (links in order messages, SEO, sitemap) |

These are `NEXT_PUBLIC_*` values, so they are fixed at **build** time. Change
them and rebuild the image.

## Local development

```bash
npm install
npm run dev
```

## Production with Docker (port 3001)

Build and start:

```bash
docker compose up -d --build
```

The site is then served on `http://<server>:3001`.

To use other values, put them in a `.env` file next to `docker-compose.yml`
(or export them) before building:

```bash
NEXT_PUBLIC_SITE_URL=https://qaf-perfum.shop
NEXT_PUBLIC_STORE_SLUG=qaf-perfum
```

Useful commands:

```bash
docker compose logs -f        # follow logs
docker compose restart        # restart
docker compose down           # stop and remove the container
```

Without compose:

```bash
docker build -t qaf-store .
docker run -d --name qaf-store -p 3001:3001 --restart unless-stopped qaf-store
```

### Notes

- The build fetches data from the API to pre-render pages, so the build
  machine needs internet access.
- Cached pages and optimized images are kept in the `next-cache` volume.
- Put the container behind a reverse proxy (Nginx, Caddy, Traefik…) that
  serves `qaf-perfum.shop` over HTTPS and forwards to port 3001.
