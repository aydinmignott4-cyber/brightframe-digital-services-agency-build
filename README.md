# Brightframe Digital

The website, ordering system and admin dashboard for Brightframe Digital.

- **Going live:** [docs/LAUNCH_GUIDE.md](docs/LAUNCH_GUIDE.md)
- **Getting customers:** [docs/LAUNCH_PLAN.md](docs/LAUNCH_PLAN.md), also a checklist in the dashboard

Built with Next.js, TypeScript, Tailwind CSS, PostgreSQL and Stripe Checkout.

## Run it on your computer
Needs Node 22+ and a Postgres database.

```
npm install
cp .env.example .env.local     # fill in the first four values
npm run migrate
npm run dev
```

## Where things are
| Folder | Contents |
|---|---|
| `app/(site)` | Public pages and customer accounts |
| `app/admin` | Dashboard |
| `app/actions` | Everything forms do; each admin action checks for the admin account |
| `app/api` | Stripe webhook, file upload and download |
| `lib` | Sign-in, payments, email, AI, business search |
| `db` | Tables and starter content |
| `tests` | End-to-end tests |

## Tests
`npm run build && TEST_DATABASE_URL=postgres://localhost/brightframe_test npm test`

They need Playwright and an empty database, which they wipe. Stripe, Resend, Anthropic and OpenStreetMap are replaced by local stand-ins, so passing tests don't prove your real keys work. Use **Setup > Test connection** for that.
