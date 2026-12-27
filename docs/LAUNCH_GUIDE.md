# Launch guide

Do steps 1 to 4 in order. They take about an hour. Steps 5 to 7 can wait.
You can do all of this in a web browser; a computer is easier than a phone for steps 1 to 4.

| Account | What it's for | Cost to start |
|---|---|---|
| GitHub | Holds the code | Free |
| Neon | Database | Free plan |
| Render | Runs the website | Free plan, or about $7 a month so it never sleeps |
| Stripe | Card payments | No monthly fee; a fee on each sale |
| Domain name | Your own web address | Usually $10 to $20 a year |
| Resend | Sends order emails | Free plan; needs your domain |
| Anthropic | AI writing | Pay as you go; $5 of credit goes a long way |

Prices change, so check each site before you sign up. Don't use Vercel's free plan for this: it doesn't allow business use.

## 1. Put the code on GitHub
1. Create an account at github.com and a new **private** repository called `brightframe-digital`.
2. Upload everything in this project folder. Leave out `node_modules`, `.next` and `.env.local`.

## 2. Create the database
1. Sign up at neon.com and create a project in the region closest to you.
2. Click **Connect** and copy the connection string. It starts with `postgresql://`.
3. Treat it like a password.

## 3. Put the website online
1. Sign up at render.com with your GitHub account.
2. Choose **New**, then **Blueprint**, then your repository.
3. Fill in these values and leave the rest empty for now:
   - `DATABASE_URL`: the string from step 2
   - `SITE_URL`: `https://brightframe-digital.onrender.com` (if Render gives you a different address, correct this afterwards)
   - `ADMIN_EMAIL`: your email
   - `ADMIN_PASSWORD`: a new password of 12 or more characters, saved in a password manager
4. Wait for the deploy to finish. It creates the database tables, your services and your admin login by itself.
5. Open your site, choose **Sign in**, and use your admin email and password. You'll land on the dashboard.
6. On your iPhone, open `/admin` in Safari, tap Share, then **Add to Home Screen**.

On the free plan the site sleeps after 15 quiet minutes, and the next visitor waits about a minute. Move to the paid plan before you start sending people to it.

## 4. Connect payments, in test mode first
1. Sign up at stripe.com and stay in test mode (Stripe also calls this a sandbox).
2. Copy the **secret key** (`sk_test_...`) from the API keys page.
3. In your dashboard, open **Setup** and copy the webhook address. In Stripe, open **Webhooks**, create an event destination with that address, and select the six events listed on the Setup page.
4. Copy its **signing secret** (`whsec_...`).
5. In Render, open your service, then **Environment**, and add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Save and let it redeploy.
6. Test everything: create a customer account with a different email, place an order, and pay with card `4242 4242 4242 4242`, any future date and any CVC. Then check that:
   - the order shows as paid in your dashboard
   - Setup shows a recent message from Stripe
   - a refund from the order page works

### Taking real money
Finish Stripe's account activation (identity and bank details). Switch Stripe to live mode, create the webhook again there, and replace **both** values in Render with the live ones. Buy your cheapest package yourself with a real card, then refund it.

The dashboard adds test and live payments together. If you want to start real sales from zero, create a fresh Neon database for `DATABASE_URL` when you go live.

## 5. Your own domain
1. Buy a domain from any registrar.
2. In Render, open **Settings**, then **Custom Domains**, and follow the DNS instructions.
3. Change `SITE_URL` to the new address, and update the webhook address in Stripe.

## 6. Email
1. Sign up at resend.com, add your domain, and add the DNS records it shows.
2. Create an API key. In Render, set `RESEND_API_KEY`, and set `EMAIL_FROM` to something like `Brightframe Digital <hello@yourdomain.com>`.
3. In Setup, press **Test connection**.

Until then the site works, but customers have to check their account for updates. **Emails** in the dashboard shows what wasn't sent.

## 7. AI writing
1. Create an account at platform.claude.com, add a small amount of credit, set a monthly spending limit, and create an API key.
2. Set `ANTHROPIC_API_KEY` in Render and press **Test connection** in Setup.
3. To spend less per draft, set `ANTHROPIC_MODEL` to `claude-haiku-5-5`.

Without a key, **Copy prompt** gives you the same prompt to paste into an AI chat app.

## Running the business each day

**A new order:** you get an email and it appears on Overview. Read the brief, then **Accept** or **Decline**. Declining doesn't refund automatically: use **Refund this customer** on the same page.

**Doing the work:** set the status to In progress. Ask questions under Messages. Use the AI help for a checklist or first draft, and check everything it writes.

**Delivering:** upload the finished files, or add a link for anything over 10 MB, then set the status to **Ready for your review**. The customer can approve it or ask for changes.

**Paid another way:** open the unpaid order and record the payment.

**Prices:** Services and prices. New orders use the new price; existing orders keep theirs.

**Discounts:** make one code per campaign, and check Growth to see which codes and sources bring orders.

**Customers:** each customer's page has their orders and contact details, a password reset link, and options to block or delete them.

**Finding work:** Find businesses, then Leads. First contact goes through your own email app, because email services like Resend ban cold email. Always look a business up before writing: some do have a website that isn't on the map.

## If something goes wrong
- **Forgot the admin password:** in Render, set `ADMIN_PASSWORD` to a new one and `ADMIN_RESET` to `true`, deploy, then delete `ADMIN_RESET`.
- **Paid in Stripe but not on the site:** check that the webhook address and signing secret match the same mode, test or live. Stripe retries, and you can resend an event from its Webhooks page.
- **The deploy failed:** read the last lines of the log in Render. A missing or wrong `DATABASE_URL` is the most common cause.
- **Backups:** Neon's free plan keeps only a short history. Once you have paying customers, export the database monthly or move to a paid plan.

## Before you take real customers
- Check whether you need to register the business or a trade name, and whether your state taxes digital services.
- Read the terms and privacy policy and make sure they match how you work. They're starting points, not legal advice.
