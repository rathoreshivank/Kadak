# Kadak

A full-stack Indian coffee and chai store. Browse single-estate coffees and small-lot teas, filter by roast or tea type, check out with Cash on Delivery or Razorpay, and manage the catalogue from an admin panel.

Built as a learning project to practise the parts of e-commerce that are easy to get wrong: stock that never goes negative, payments that are verified on the server, and carts that survive admin edits.

**[Live store](https://kadak-store.shivankrathore-31.workers.dev)** · **[API health](https://kadak-server-1-0-0.onrender.com/health)** · Docker images: `shivanksky/kadak-server:1.0.0`, `shivanksky/kadak-client:1.0.0` · MIT licence

| Desktop | Phone |
| :---: | :---: |
| <img src=".github/screenshots/desktop-home.png" alt="Home page on desktop" width="620"> | <img src=".github/screenshots/mobile-home.png" alt="Home page on phone" width="200"> |
| <img src=".github/screenshots/desktop-shop.png" alt="Shop page with filters on desktop" width="620"> | <img src=".github/screenshots/mobile-shop.png" alt="Shop page on phone" width="200"> |
| <img src=".github/screenshots/desktop-product.png" alt="Product page on desktop" width="620"> | <img src=".github/screenshots/mobile-product.png" alt="Product page on phone" width="200"> |

## How it works

```mermaid
flowchart LR
  B["Browser"] --> CF["Cloudflare Workers<br/>static React build"]
  B -->|"/api/*"| API["Render<br/>Express in Docker"]
  API --> DB[("MongoDB Atlas")]
  API -->|"create order"| RZ["Razorpay"]
  RZ -->|"webhook"| API
  B -->|"signed upload"| CL["Cloudinary"]
```

The React app is plain static files served from Cloudflare's edge. Every `/api` call goes to an Express server running as a Docker container on Render, which talks to MongoDB Atlas.

- **Browsing:** filters live in the URL (`/shop?category=coffee&roastLevel=Dark`), so any filtered view can be shared or bookmarked. Product pages are prefetched when you hover a card, so they open instantly.
- **Cart:** quantity changes show up immediately and roll back with a message if the server rejects them.
- **Checkout:** Cash on Delivery reserves stock in a single atomic database update, so two people can't buy the last bag. Razorpay payments are confirmed only after the server checks Razorpay's signature; a webhook covers the case where the buyer closes the tab mid-payment.
- **Admin:** editing a product keeps each size variant's ID, so items already sitting in customers' carts don't break. Images upload straight from the browser to Cloudinary using a signature the server issues.

## Design decisions

| Decision | Why |
| :--- | :--- |
| Atomic `updateOne` stock checks instead of transactions | Works on any MongoDB, including a single local node, and still prevents overselling |
| Payment marked paid in one guarded update | The browser callback and the webhook can both arrive; stock is only deducted once |
| `GET /health` returns `503` when the database is down | Docker and Render stop sending traffic to a container that can't reach MongoDB |
| Graceful shutdown on `SIGTERM` | Redeploys finish in-flight requests instead of cutting them off |
| Seed script refuses to run in production | It deletes all products first; one wrong command shouldn't wipe a live store |
| Checkout and Admin load as separate chunks | Shoppers don't download admin code |

## Run locally

You need Node 20.19+ (24 recommended) and a MongoDB connection string (Atlas or local).

```bash
cp server/.env.example server/.env    # fill in MONGODB_URI, JWT_SECRET, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
npm --prefix server install
npm --prefix client install
npm --prefix server run dev           # API on :5000
npm --prefix client run dev           # store on :5173, proxies /api to :5000
```

Optional sample data (replaces all products — use a dev database): `npm --prefix server run seed`

**Or with Docker:** `docker compose up -d --build`, then open `http://localhost:8080`.

## Known limitations

| Area | Limitation |
| :--- | :--- |
| Hosting | The API is on Render's free tier and sleeps after 15 minutes idle. The first request after that takes about 40–60 seconds. |
| Auth | The login token is kept in `localStorage`. Simple, but readable by any script running on the page. |
| Payments | Online payments use Razorpay only (INR). |
| Tests | Backend tests need a real MongoDB database whose name contains `test` (`TEST_MONGO_URI`). |

## Project layout

```text
Kadak/
├── client/                     React 19 + Vite storefront and admin
│   ├── public/                 Static images (hero, logo, brew guide)
│   ├── src/
│   │   ├── api/                Fetch wrappers for each API area
│   │   ├── components/
│   │   │   ├── admin/          Product editor, image uploader, pager
│   │   │   ├── cart/           Cart drawer and line items
│   │   │   ├── layout/         Navbar, footer, protected and admin routes
│   │   │   ├── product/        Cards, filters, quick view, variant picker
│   │   │   └── ui/             Buttons, inputs, modal, skeletons
│   │   ├── context/            Auth and cart-drawer state
│   │   ├── hooks/              useCart (optimistic updates)
│   │   ├── pages/              Home, shop, product, checkout, orders
│   │   │   └── admin/          Admin products and orders
│   │   ├── tests/              Vitest + Testing Library
│   │   └── utils/              Currency, Razorpay loader, image sizes
│   ├── Dockerfile              Multi-stage build to Nginx
│   ├── nginx.conf              SPA routing and /api proxy
│   └── wrangler.jsonc          Cloudflare Workers config
├── server/                     Express 5 API
│   ├── seed/                   Sample catalogue and seed script
│   ├── src/
│   │   ├── config/             MongoDB and Razorpay setup
│   │   ├── constants/          Allowed product and order values
│   │   ├── controllers/        Auth, products, cart, orders, uploads
│   │   ├── middleware/         JWT auth and rate limiting
│   │   ├── models/             User, Product, Cart, Order
│   │   ├── routes/             URL to controller mapping
│   │   ├── utils/              Token and cart helpers
│   │   ├── app.js              Middleware, routes, /health
│   │   └── server.js           Startup and graceful shutdown
│   ├── tests/                  API integration tests (Supertest)
│   ├── Dockerfile              Non-root Node 24 image
│   └── .env.example            Environment variables to fill in
└── compose.yaml                Runs client and server together
```

## Contributing

Found a bug or want to improve something? Fixes are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, project rules, and how to open a pull request.

## Licence

[MIT](LICENSE)

## Author

**Shivank Singh** · [shivankrathore.31@gmail.com](mailto:shivankrathore.31@gmail.com) · [GitHub](https://github.com/rathoreshivank)
