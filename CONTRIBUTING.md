# Contributing to Kadak

Thanks for taking a look. Kadak is a learning project, so bug reports, small fixes, and clearer docs are all genuinely useful.

## Before you start

- **Small fixes** (typos, broken styles, obvious bugs): open a pull request directly.
- **Anything bigger** (new features, changing how checkout or stock works): open an issue first and describe the idea, so we can agree on the approach before you write code.

## Workflow

1. **Fork and branch** — name the branch after the change: `fix/shop-sort-arrow` or `feat/order-email`.
2. **Make the change** — keep it to one fix or feature per pull request.
3. **Run the checks** below and make sure they pass with no errors or warnings.
4. **Open a pull request against `main`** — say what changed, why, and how you tested it. Add screenshots for anything visual (desktop and phone). Link the issue if there is one (`Closes #12`).

## Local setup

```bash
git clone https://github.com/rathoreshivank/Kadak.git
cd Kadak
cp server/.env.example server/.env    # needs MONGODB_URI, JWT_SECRET, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
npm --prefix server install
npm --prefix client install
npm --prefix server run dev           # API on :5000
npm --prefix client run dev           # store on :5173
```

Use your own MongoDB database (a free Atlas cluster works) and Razorpay **test** keys. Never commit `.env` files.

## Where things live

| You want to change… | Look in |
| :--- | :--- |
| Pages and routes | `client/src/pages/`, `client/src/App.jsx` |
| Product cards, filters, cart drawer | `client/src/components/` |
| API calls from the browser | `client/src/api/` |
| Cart behaviour (optimistic updates) | `client/src/hooks/useCart.js` |
| Colours, fonts, spacing | `client/src/index.css` (Tailwind `@theme`) |
| API endpoints | `server/src/routes/`, `server/src/controllers/` |
| Database shape | `server/src/models/` |
| Orders, payments, stock | `server/src/controllers/orderController.js` |

## Project rules

These keep the store correct and consistent. Pull requests that break them will be asked to change.

**Data and security**
- Don't change existing API request or response shapes without discussing it in an issue first.
- When editing products in admin, keep each variant's existing `_id`. New variants are sent without one.
- Never show `paymentInfo.razorpaySignature` anywhere in the UI.
- Secrets belong in `server/.env` only. Anything starting with `VITE_` ends up in public browser code.

**Design**
- Square corners everywhere (no `rounded-md`, `rounded-lg`, or `rounded-full`), thin `#e8e8e1` borders, no heavy shadows.
- Use the colours already defined in `client/src/index.css`. Cormorant for headings, Jost for labels and buttons.
- No emojis in the interface; use `lucide-react` icons with `strokeWidth={1.5}`.
- Only show real data from the API. No made-up ratings, reviews, or stats.
- Keep animations subtle (150–200ms fades or colour changes).

**Dependencies**
- Don't add UI kits (MUI, Chakra, shadcn and similar) or state libraries (Redux, Zustand). Ask in an issue if you think something new is needed.

## Checks to run

```bash
npm --prefix client run lint
npm --prefix client test
npm --prefix client run build
npm --prefix server run lint
```

If you changed `server/`, also run the backend tests against a database whose name contains `test`:

```bash
TEST_MONGO_URI="mongodb://127.0.0.1:27017/kadak_test" npm --prefix server test
```

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): short description`.

| Type | Use for |
| :--- | :--- |
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Formatting, no logic change |
| `refactor` | Restructuring without changing behaviour |
| `perf` | Speed improvements |
| `test` | Adding or updating tests |
| `chore` | Tooling, dependencies, build setup |

Scopes: `client`, `server`, `shop`, `cart`, `checkout`, `admin`, `auth`, `orders`, `docker`, `deploy`, `docs`, `deps`.

Good: `fix(shop): remove duplicate arrow on sort dropdown` · `feat(admin): add stock filter` · `docs: add screenshots to README`
Not useful: `fixed stuff`, `WIP`, `changes`

## Reporting bugs

Open an issue with:
- what you did, what you expected, and what happened
- the page URL, browser, and whether it was desktop or phone
- a screenshot or the browser console error if you have one

## Licence

By contributing, you agree your changes are released under the project's [MIT licence](LICENSE).
