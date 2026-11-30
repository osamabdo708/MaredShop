# MaredShop

Multi-vendor marketplace on top of the Mared storefront API. It lists every
store that turned on "Show in MaredShop", with one cart across stores.

Routes:

| Path | Content |
|---|---|
| `/` | Marketplace home (categories, stores, product rails) |
| `/stores` | Store directory with search |
| `/shop` | Products from every store (`/storefront/catalog`), filters by category, store, section |
| `/store/{slug}` | A store's own storefront (home, `/shop`, `/product/{slug}`, `/offers`, policies) |

The cart keeps lines from several stores. Each store is checked out on its
own (orders go to `/storefront/{slug}/orders`), with that store's offers,
shipping and payment methods.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `https://appback.mared.site/functions/v1/storefront` | Storefront API |
| `NEXT_PUBLIC_SITE_URL` | `https://mared.shop` | Public domain (links in order messages, SEO, sitemap) |

These are `NEXT_PUBLIC_*` values, so they are fixed at **build** time. Change
them and rebuild the image.

## Local development

```bash
npm install
npm run dev
```

## Production with Docker (port 8083)

Build and start:

```bash
docker compose up -d --build
```

The site is then served on `http://<server>:8083`.

To use other values, put them in a `.env` file next to `docker-compose.yml`
(or export them) before building:

```bash
NEXT_PUBLIC_SITE_URL=https://mared.shop
```

Useful commands:

```bash
docker compose logs -f        # follow logs
docker compose restart        # restart
docker compose down           # stop and remove the container
```

Without compose:

```bash
docker build -t mared-shop .
docker run -d --name mared-shop -p 8083:8083 --restart unless-stopped mared-shop
```

### Notes

- The build fetches data from the API to pre-render pages, so the build
  machine needs internet access.
- Cached pages and optimized images are kept in the `next-cache` volume.
- Put the container behind a reverse proxy (Nginx, Caddy, Traefik…) that
  serves `mared.shop` over HTTPS and forwards to port 8083.
