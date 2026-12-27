// End-to-end tests: a real browser and a real Postgres database, with local stand-ins for outside services.
// Usage: TEST_DATABASE_URL=postgres://... npm test     (needs Playwright; the database is wiped)
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import postgres from "postgres";
import { calls, flags, startStubs, webhook } from "./stubs.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const DB = process.env.TEST_DATABASE_URL;
if (!DB || !/test/.test(new URL(DB).pathname)) { console.error("Set TEST_DATABASE_URL to a database with \"test\" in its name."); process.exit(1); }
const PORT = 3100, STUB = 4100, APP = `http://localhost:${PORT}`, S = `http://localhost:${STUB}`, SECRET = "whsec_test";
const ADMIN = { email: "boss@example.com", password: "admin-password-1" };
const env = { ...process.env, DATABASE_URL: DB, SITE_URL: APP, ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password, ADMIN_RESET: "",
  STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_API_BASE: S, RESEND_API_KEY: "re_x", EMAIL_FROM: "Test <t@example.com>", RESEND_API_BASE: S,
  ANTHROPIC_API_KEY: "sk-ant-x", ANTHROPIC_MODEL: "", ANTHROPIC_BASE_URL: S, NOMINATIM_BASE: S, OVERPASS_URL: `${S}/overpass` };

const sql = postgres(DB, { max: 3, onnotice: () => {} });
await sql.unsafe("drop schema public cascade; create schema public");
execFileSync("node", ["scripts/migrate.mjs"], { env, stdio: "inherit" });
const { server } = await startStubs(STUB, APP, SECRET);
const app = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], { env, stdio: ["ignore", "ignore", "inherit"] });
for (let i = 0; i < 60; i++) { try { if ((await fetch(APP + "/api/health")).ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }

const browser = await chromium.launch();
let pass = 0; const failed = [];
const ok = (cond, name) => { if (cond) { pass++; console.log("  ok   " + name); } else { failed.push(name); console.log("  FAIL " + name); } };
const newPage = async (opts) => { const c = await browser.newContext(opts); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on("dialog", (d) => d.accept()); p.on("pageerror", (e) => ok(false, "page error: " + e.message)); return p; };
const seen = (p, t) => p.getByText(t).first().waitFor().then(() => true, () => false);
async function signUp(p, name, email, next = "") {
  await p.goto(`${APP}/register${next ? "?next=" + encodeURIComponent(next) : ""}`);
  await p.getByLabel("Your name").fill(name); await p.getByLabel("Email").fill(email); await p.getByLabel("Password").fill("long-password-1");
  await p.getByRole("button", { name: "Create account" }).click();
  await p.waitForURL((u) => !u.pathname.startsWith("/register"));
}
async function signIn(p, who) { await p.goto(APP + "/login"); await p.getByLabel("Email").fill(who.email); await p.getByLabel("Password").fill(who.password); await p.getByRole("button", { name: "Sign in" }).click(); await p.waitForURL((u) => !u.pathname.startsWith("/login")); }
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
async function order(p, slug, { files = [], code } = {}) {
  await p.goto(`${APP}/order/${slug}`);
  await p.getByLabel("Business name").fill("Rosa's Tacos"); await p.getByLabel("What does your business do?").fill("Tacos in Dayton"); await p.getByLabel("What do you need?").fill("A logo with a rose");
  if (files.length) await p.locator("input[type=file]").setInputFiles(files);
  if (code) { await p.getByLabel("Discount code").fill(code); await p.getByRole("button", { name: "Apply" }).click(); await p.getByText("Discount " + code.toUpperCase()).waitFor(); }
  await p.getByRole("button", { name: "Review and pay" }).click();
  await p.waitForURL(/\/checkout\//);
  return p.url().split("/").pop();
}
const get = async (id) => (await sql`select * from orders where id = ${id}`)[0];

async function purchase() {
  await sql`insert into discount_codes (code, kind, amount, max_uses) values ('SAVE20', 'percent', 20, 1)`;
  await sql`insert into leads (business, email, status) values ('Rosa''s Tacos', 'Rosa@example.com', 'quoted')`;
  const c = await newPage({ viewport: { width: 390, height: 844 } });
  await c.goto(APP + "/?utm_source=facebook"); await c.waitForFunction(() => document.cookie.includes("bf_src"));
  await c.goto(APP + "/services/logo-design");
  await c.getByRole("link", { name: "Order Essential logo" }).click();
  ok(await c.waitForURL(/login\?next=/).then(() => true, () => false), "ordering asks you to sign in first");
  await c.getByRole("link", { name: "New here? Create an account" }).click();
  await c.waitForURL(/register/);
  await c.getByLabel("Your name").fill("Rosa Diaz"); await c.getByLabel("Email").fill("rosa@example.com"); await c.getByLabel("Password").fill("long-password-1");
  await c.getByRole("button", { name: "Create account" }).click();
  ok(await c.waitForURL(/\/order\/logo-design/).then(() => true, () => false), "after registering you land back on your order");
  ok((await sql`select source from users where email = 'rosa@example.com'`)[0].source === "facebook", "campaign source is saved with the account");

  const id = await order(c, "logo-design", { files: [{ name: "rose.png", mimeType: "image/png", buffer: PNG }], code: "save20" });
  let o = await get(id);
  ok(o.total_cents === 3920 && o.status === "awaiting_payment", "20% discount applied by the server, order waits for payment");
  ok((await sql`select count(*)::int as n from files where order_id = ${id}`)[0].n === 1, "customer file is attached");
  await c.getByRole("button", { name: "Pay $39.20" }).click(); await c.locator("#cancel").click();
  ok(await seen(c, "nothing was charged"), "leaving the payment page is handled");
  await c.getByRole("button", { name: "Pay $39.20" }).click(); await c.waitForURL(/\/pay\//);
  ok(calls.stripe.filter((x) => x.path === "/v1/checkout/sessions" && x.body.includes(id)).length === 1, "an open checkout is reused, not duplicated");
  await c.locator("#pay").click(); await c.waitForURL(/account\/orders/);
  ok(await seen(c, "Thank you, your payment went through."), "payment confirmation is shown");
  o = await get(id);
  ok(o.status === "new" && o.payment_status === "paid", "order goes live only after payment");
  ok((await sql`select count(*)::int as n from payments where order_id = ${id}`)[0].n === 1, "webhook and return page record one payment, not two");
  const mail = calls.resend.filter((m) => m.subject.includes(o.number));
  ok(mail.some((m) => m.to[0] === "rosa@example.com") && mail.some((m) => m.to[0] === ADMIN.email), "confirmation goes to the customer and an alert to the owner");
  ok((await sql`select status from leads where business = 'Rosa''s Tacos'`)[0].status === "won", "matching lead is marked won");

  const c2 = await newPage(); await signUp(c2, "Second Buyer", "second@example.com");
  await c2.goto(APP + "/order/flyers"); await c2.getByLabel("Discount code").fill("SAVE20"); await c2.getByRole("button", { name: "Apply" }).click();
  ok(await seen(c2, "isn't valid or has expired"), "a one-use code can't be used twice");
  flags.webhookDelay = true;
  const id2 = await order(c2, "flyers"); await c2.getByRole("button", { name: "Pay $25" }).click(); await c2.locator("#pay").click(); await c2.waitForURL(/account\/orders/);
  ok(await seen(c2, "Thank you, your payment went through."), "payment is confirmed even if the webhook is late");
  flags.webhookDelay = false;

  const a = await newPage({ viewport: { width: 390, height: 844 } }); await signIn(a, ADMIN);
  await a.goto(`${APP}/admin/orders/${id}`); await a.getByRole("button", { name: "Accept order" }).click();
  await a.getByText("Update status").waitFor();
  ok((await get(id)).status === "accepted" && !!(await get(id)).due_at, "admin accepts the order and a due date is set");
  await a.locator("input[type=file]").setInputFiles({ name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') });
  ok(await seen(a, "File uploaded."), "admin uploads finished work");
  await c.goto(`${APP}/account/orders/${id}`);
  ok(!(await c.getByText("logo.svg").count()), "customer can't see unfinished work yet");
  await a.getByRole("button", { name: "Write customer reply" }).click(); await a.getByRole("button", { name: "Put in reply box" }).click();
  ok((await sql`select count(*)::int as n from messages where order_id = ${id}`)[0].n === 0, "AI draft is not sent on its own");
  const ai = calls.anthropic.at(-1);
  ok(ai.body.model === "claude-opus-5-6" && ai.body.messages[0].content.includes("A logo with a rose"), "AI receives the order brief");
  await a.getByRole("button", { name: "Send to customer" }).click();
  ok(await seen(a, "Sent. Customer emailed."), "admin sends the reviewed reply");
  await a.getByLabel("Status").selectOption("in_review"); await a.getByRole("button", { name: "Update and notify customer" }).click(); await a.getByText("Updated.").first().waitFor();
  await c.reload();
  ok(await seen(c, "your logo drafts are on the way"), "customer sees the message");
  ok(await seen(c, "logo.svg"), "customer sees the finished work");
  await c.getByText("Request changes").click(); await c.getByLabel("What should we change?").fill("Make the rose bigger"); await c.getByRole("button", { name: "Send change request" }).click();
  await c.waitForTimeout(800); ok((await get(id)).status === "in_progress", "customer can request changes");
  await a.reload(); ok(await seen(a, "Make the rose bigger"), "admin sees the change request");
  await a.getByLabel("Status").selectOption("in_review"); await a.getByRole("button", { name: "Update and notify customer" }).click(); await a.getByText("Updated.").first().waitFor();
  await c.reload(); await c.getByRole("button", { name: "Approve the work" }).click(); await c.waitForTimeout(800);
  ok((await get(id)).status === "completed", "customer approves and the order completes");
  await c.goto(APP + "/track"); await c.getByLabel("Order number").fill(o.number); await c.getByLabel("Email used for the order").fill("rosa@example.com"); await c.getByRole("button", { name: "Find order" }).click();
  ok(await seen(c, "Completed"), "public tracking works with number and email");

  await a.reload(); await a.getByText("Refund this customer").click(); await a.getByLabel("Amount").fill("100"); await a.getByRole("button", { name: "Refund", exact: true }).click();
  ok(await seen(a, "You can refund up to $39.20"), "refund can't exceed what was paid");
  await a.getByLabel("Amount").fill("10"); await a.getByRole("button", { name: "Refund", exact: true }).click(); await a.getByText("Refunded $10 through Stripe.").waitFor().catch(() => {});
  o = await get(id); ok(o.refunded_cents === 1000 && o.payment_status === "partially_refunded", "partial refund goes through Stripe and is recorded");
  const re = (await sql`select reference from payments where order_id = ${id} and kind = 'refund'`)[0].reference;
  await webhook(APP, SECRET, "refund.updated", { id: re, amount: 1000, payment_intent: o.stripe_payment_intent, status: "succeeded" });
  ok((await get(id)).refunded_cents === 1000, "Stripe's refund message doesn't double count");
  await webhook(APP, SECRET, "refund.created", { id: "re_dash", amount: 2920, payment_intent: o.stripe_payment_intent, status: "succeeded" });
  ok((await get(id)).payment_status === "refunded", "a refund made in Stripe's dashboard shows up here");
  await webhook(APP, SECRET, "refund.failed", { id: "re_dash", amount: 2920, payment_intent: o.stripe_payment_intent, status: "failed" });
  ok((await get(id)).refunded_cents === 1000, "a failed refund is reversed");
  await a.goto(APP + "/admin"); const [{ net }] = await sql`select sum(total_cents - refunded_cents)::int as net from orders where paid_at is not null`; ok(net > 0 && await seen(a, "$" + (net / 100).toFixed(2)), "revenue is payments minus refunds");

  await order(c2, "flyers"); const id3 = c2.url().split("/").pop();
  await a.goto(`${APP}/admin/orders/${id3}`); await a.getByLabel("How were you paid?").fill("cash"); await a.getByRole("button", { name: "Record $25 payment" }).click(); await a.getByRole("button", { name: "Accept order" }).waitFor();
  ok((await get(id3)).payment_status === "paid", "admin can record a cash payment");
  void id2;
}

async function security() {
  const v = await newPage(); await signUp(v, "Victim", "victim@example.com"); const id = await order(v, "flyers", { files: [{ name: "secret.png", mimeType: "image/png", buffer: PNG }] });
  const file = (await sql`select id from files where order_id = ${id}`)[0].id;
  const x = await newPage(); await signUp(x, "Mallory", "mallory@example.com");
  const status = async (p, path) => (await p.request.get(APP + path, { maxRedirects: 0 })).status();
  ok(await status(v, `/api/files/${file}`) === 200, "owner can open their own file");
  const h = (await v.request.get(`${APP}/api/files/${file}`)).headers();
  ok(h["content-disposition"].startsWith("attachment") && h["content-security-policy"].includes("sandbox"), "files are served as safe downloads");
  ok(await status(x, `/api/files/${file}`) === 404, "another customer can't open the file");
  ok(await status(x, `/account/orders/${id}`) === 404 && await status(x, `/checkout/${id}`) === 404, "another customer can't open the order or its checkout");
  const up = (p, order, name, buffer, origin = APP) => p.request.post(APP + "/api/upload", { headers: { origin }, multipart: { order, file: { name, mimeType: "image/png", buffer } } });
  ok((await up(x, id, "a.png", PNG)).status() === 404, "another customer can't add files to the order");
  ok((await up(v, id, "a.png", PNG, "https://evil.example")).status() === 403, "uploads from other websites are blocked");
  ok((await up(v, id, "evil.png", Buffer.from("<script>alert(1)</script>"))).status() === 400, "a script disguised as an image is refused");
  ok((await up(v, id, "a.svg", Buffer.from("<svg onload='x'/>"))).status() === 400, "customers can't upload SVG");
  ok((await up(v, id, "run.exe", PNG)).status() === 400, "file name and contents must match");
  ok((await up(v, id, "big.png", Buffer.concat([PNG, Buffer.alloc(10.5 * 1048576)]))).status() === 413, "files over 10 MB are refused");
  for (const path of ["", "/orders", `/orders/${id}`, "/customers", "/services", "/leads", "/leads/new", "/leads/1", "/finder", "/ai", "/templates", "/discounts", "/growth", "/content", "/portfolio", "/emails", "/setup", "/launch", "/more"]) {
    const r = await x.request.get(APP + "/admin" + path, { maxRedirects: 0 }), t = await r.text();
    if (r.status() !== 404 || /Revenue by month|Overview<\/h1>/.test(t)) ok(false, `customer blocked from /admin${path} (got ${r.status()})`);
  }
  ok(true, "customers get a 404 on all 19 admin pages checked");
  const anon = await newPage(); await anon.goto(APP + "/admin"); ok(anon.url().includes("/login"), "signed-out visitors to /admin are sent to sign in");

  // Replay a real admin action with a customer's session.
  const a = await newPage(); await signIn(a, ADMIN); await a.goto(APP + "/admin/discounts");
  await a.getByLabel("Code").fill("REPLAY"); await a.getByLabel("Amount").fill("10");
  const [req] = await Promise.all([a.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]), a.getByRole("button", { name: "Create code" }).click()]);
  await a.getByText("REPLAY is live.").waitFor(); await sql`delete from discount_codes where code = 'REPLAY'`;
  const replay = (p, extra = {}) => p.request.post(APP + "/admin/discounts", { headers: { "next-action": req.headers()["next-action"], "content-type": req.headers()["content-type"], accept: "text/x-component", origin: APP, ...extra }, data: req.postDataBuffer(), maxRedirects: 0 });
  await replay(x); ok(!(await sql`select 1 from discount_codes where code = 'REPLAY'`).length, "a customer replaying an admin action changes nothing");
  await replay(a, { origin: "https://evil.example" }).catch(() => {}); ok(!(await sql`select 1 from discount_codes where code = 'REPLAY'`).length, "admin actions from other websites are blocked");
  await replay(a); ok((await sql`select 1 from discount_codes where code = 'REPLAY'`).length === 1, "(control) the same request works for the admin");

  const bad = await fetch(APP + "/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": "t=1,v1=00" }, body: "{}" }); ok(bad.status === 400, "forged payment messages are refused");
  const o = await get(id);
  const w = await webhook(APP, SECRET, "checkout.session.completed", { metadata: { order_id: id }, payment_status: "paid", status: "complete", currency: "usd", amount_total: 100, payment_intent: "pi_low" }).catch((e) => ({ status: 0, e }));
  ok(w.status === 500 && !(await get(id)).paid_at, "a payment for the wrong amount doesn't mark the order paid");
  await v.goto(`${APP}/account/orders/${id}?session_id=cs_test_fake`); ok(!(await get(id)).paid_at, "editing the address bar can't mark an order paid");
  const good = { metadata: { order_id: id }, payment_status: "paid", status: "complete", currency: "usd", amount_total: o.total_cents, payment_intent: "pi_sec" };
  await Promise.all([1, 2, 3].map((i) => webhook(APP, SECRET, "checkout.session.completed", good, `evt_same_${i}`)));
  ok((await sql`select count(*)::int as n from payments where order_id = ${id}`)[0].n === 1, "three payment messages at once record one payment");

  const l = await newPage(); let last = "";
  for (let i = 0; i < 11; i++) { await l.goto(APP + "/login"); await l.getByLabel("Email").fill("victim@example.com"); await l.getByLabel("Password").fill("wrong"); await l.getByRole("button", { name: "Sign in" }).click(); last = await l.locator("form [role=status] p").innerText(); }
  ok(last.includes("Too many attempts"), "repeated wrong passwords are blocked");
  await l.goto(APP + "/forgot"); await l.getByLabel("Email").fill("mallory@example.com"); await l.getByRole("button", { name: "Send reset link" }).click(); await l.getByText("reset link is on its way").waitFor();
  const link = calls.resend.findLast((m) => m.subject === "Reset your password").text.match(/http\S+/)[0];
  ok((await sql`select body from emails where subject = 'Reset your password'`).every((e) => !e.body.includes("token=")), "reset links are kept out of the email log");
  await l.goto(link); await l.getByLabel("New password").fill("brand-new-pass-9"); await l.getByRole("button", { name: "Save password" }).click(); ok(await l.waitForURL(/\/account/).then(() => true, () => false), "password reset works");
  await x.goto(APP + "/account"); ok(x.url().includes("/login"), "a reset signs out other devices");
  await l.context().clearCookies(); await l.goto(link); await l.getByLabel("New password").fill("another-pass-99"); await l.getByRole("button", { name: "Save password" }).click(); ok(await seen(l, "expired or was already used"), "a reset link works once");
  const e = await newPage(); await e.goto(APP + "/login?next=//evil.example"); await e.getByLabel("Email").fill("mallory@example.com"); await e.getByLabel("Password").fill("brand-new-pass-9"); await e.getByRole("button", { name: "Sign in" }).click(); await e.waitForURL(/\/account$/).catch(() => {}); ok(e.url() === APP + "/account", "sign-in can't redirect to another website");
}

async function growth() {
  const v = await newPage(); await v.goto(APP + "/contact"); await v.getByLabel("Your name").fill("Dana Fox"); await v.getByLabel("Email").fill("dana@example.com"); await v.getByLabel("How can we help?").fill("I need a site"); await v.getByRole("button", { name: "Send message" }).click();
  ok(await seen(v, "We've got your message"), "contact form works");
  const a = await newPage(); await signIn(a, ADMIN);
  await a.goto(APP + "/admin/leads?show=due"); ok(await seen(a, "Dana Fox"), "inquiry becomes a lead due for follow-up today");
  await a.goto(APP + "/admin/finder"); await a.getByLabel("Town, city or neighborhood").fill("Dayton, Ohio"); await a.getByLabel("Type of business").selectOption("beauty"); await a.getByRole("button", { name: "Search" }).click(); await a.getByText("Lou's Barber Shop").waitFor();
  ok(calls.osm.at(-1).includes('[!"website"]') && (await a.getByRole("checkbox").count()) === 2, "finder asks for businesses with no website and skips unnamed ones");
  await a.getByRole("button", { name: "Select all" }).click(); await a.getByRole("button", { name: "Add 2 to leads" }).click(); ok(await seen(a, "Added 2."), "found businesses become leads");
  const lead = (await sql`select id from leads where business = 'Lou''s Barber Shop'`)[0].id;
  await sql`update leads set email = 'lou@example.com' where id = ${lead}`;
  await a.goto(`${APP}/admin/leads/${lead}`); ok((await a.getByLabel("Message", { exact: true }).inputValue()).includes("Lou's Barber Shop"), "template fills in the business name");
  ok(!(await a.getByRole("button", { name: "Send from the website" }).count()) && (await a.getByRole("link", { name: "Open in my email app" }).getAttribute("href")).startsWith("mailto:lou"), "cold leads open in your own email app, never auto-sent");
  await a.getByRole("button", { name: "Mark as contacted" }).click(); await a.getByText("Logged.").waitFor();
  const [l] = await sql`select status, (follow_up - current_date) as days from leads where id = ${lead}`; ok(l.status === "contacted" && l.days === 5, "contact is logged with a follow-up in 5 days");
  const ics = await (await a.request.get(`${APP}/api/leads/${lead}/calendar`)).text(); ok(ics.includes("BEGIN:VALARM") && ics.includes("Lou's Barber Shop"), "follow-up can be added to a phone calendar");
  const dana = (await sql`select id from leads where email = 'dana@example.com'`)[0].id;
  await a.goto(`${APP}/admin/leads/${dana}`); await a.getByLabel("Message", { exact: true }).fill("Hello Dana"); await a.getByRole("button", { name: "Send from the website" }).click(); ok(await seen(a, "Add your postal address"), "marketing email needs a postal address first");
  await a.goto(APP + "/admin/content"); await a.getByLabel("Postal address").fill("PO Box 9, Dayton OH"); await a.locator("section", { hasText: "Contact details" }).getByRole("button", { name: "Save" }).click(); await a.getByText("Saved. The website is updated.").waitFor();
  await a.goto(`${APP}/admin/leads/${dana}`); await a.getByLabel("Message", { exact: true }).fill("Hello Dana"); await a.getByRole("button", { name: "Send from the website" }).click(); await a.getByText("Sent. A follow-up").waitFor();
  ok(calls.resend.some((m) => m.to[0] === "dana@example.com" && m.text.includes("PO Box 9") && m.text.includes("stop")), "approved email goes out with address and opt-out");
  await a.getByRole("button", { name: "Mark do not contact" }).click(); ok(await seen(a, "outreach is switched off"), "do-not-contact blocks outreach");

  await a.goto(APP + "/admin/services"); const web = a.locator("section", { has: a.getByRole("heading", { name: "Website creation" }) });
  await web.getByText("Basic website").click(); await web.getByLabel("Price in dollars").first().fill("175"); await web.getByRole("button", { name: "Save package" }).first().click(); await a.getByText("New orders will be charged $175.").waitFor();
  await v.goto(APP + "/pricing"); ok(await seen(v, "$175"), "a price change shows on the website straight away");
  const add = a.locator("section", { has: a.getByRole("heading", { name: "Add a new service" }) }); await add.getByLabel("Name").fill("Menu design"); await add.getByLabel("One-line summary").fill("Menus people read"); await add.getByLabel("Description").fill("Menus."); await add.getByRole("button", { name: "Add service" }).click(); await a.getByText("Service added.").waitFor();
  await v.goto(APP + "/services"); ok(!(await v.getByText("Menu design").count()), "a service with nothing to buy stays hidden");
  await a.reload(); const menu = a.locator("section", { has: a.getByRole("heading", { name: "Menu design" }) }); await menu.getByText("Add a package").click(); await menu.getByLabel("Package name").fill("One menu"); await menu.getByLabel("Price in dollars").fill("60"); await menu.getByRole("button", { name: "Add package" }).click(); await a.getByText("Package added.").waitFor().catch(() => {});
  await v.goto(APP + "/services/menu-design"); ok(await seen(v, "Order One menu"), "a new service can be sold");
  await a.goto(APP + "/admin/portfolio"); const pf = a.locator("section", { has: a.getByRole("heading", { name: "Add a project" }) }); await pf.getByLabel("Title").fill("Real client"); await pf.getByLabel("Category").fill("Logo design"); await pf.getByLabel("Description").fill("Made it."); await pf.getByLabel("Image").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: PNG }); await pf.getByRole("button", { name: "Add project" }).click(); await a.getByText("The portfolio is updated.").waitFor();
  await v.goto(APP + "/portfolio"); const src = await v.locator('img[alt^="Real client"]').getAttribute("src"); ok((await v.request.get(APP + src)).status() === 200, "portfolio image is public");
  await a.goto(APP + "/admin/ai"); await a.getByLabel("Your notes").fill("Taco truck, Tuesday deal"); await a.getByRole("button", { name: "Write social captions" }).click(); await a.getByLabel("Draft. Check every fact before you use it.").waitFor(); ok((await sql`select 1 from ai_drafts where input = 'Taco truck, Tuesday deal' and status = 'draft'`).length === 1, "AI drafts are saved for review");
  await a.goto(APP + "/admin/launch"); await a.getByRole("checkbox").first().check(); await a.waitForTimeout(500); await a.reload(); ok(await seen(a, "1 of"), "launch plan progress is saved");
  flags.emailFails = true; await a.goto(APP + "/admin/setup"); await a.locator("section", { hasText: "Email (Resend)" }).getByRole("button").click(); ok(await seen(a, "Resend rejected the email"), "a failed email is reported as failed"); flags.emailFails = false;
  const r1 = await newPage(); await signUp(r1, "Referrer", "ref@example.com"); const code = (await sql`select referral_code from users where email = 'ref@example.com'`)[0].referral_code;
  const r2 = await newPage(); await r2.goto(`${APP}/?ref=${code}`); await r2.waitForFunction(() => document.cookie.includes("bf_src")); await signUp(r2, "Friend", "friend@example.com");
  await a.goto(APP + "/admin/growth"); ok(await seen(a, "Referrer"), "referrals are tracked");
}

const groups = { purchase, security, growth };
const only = process.argv.slice(2);
await Promise.all(Object.entries(groups).filter(([k]) => !only.length || only.includes(k)).map(([k, f]) => f().catch((e) => { failed.push(`${k}: ${e.message.split("\n").slice(0, 4).join(" ")}`); console.log(`  FAIL ${k} stopped:`, e.message.split("\n").slice(0, 6).join("\n"), e.stack.match(/run\.mjs:\d+/g)?.[0]); })));
console.log(`\n${pass} passed, ${failed.length} failed`); failed.forEach((f) => console.log("  - " + f));
await browser.close(); app.kill(); server.close(); server.closeAllConnections(); await sql.end();
process.exit(failed.length ? 1 : 0);
