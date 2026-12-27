// Local stand-ins for outside services, used only by the tests. They record what the app sends.
import http from "node:http";
import { createHmac } from "node:crypto";

export const calls = { stripe: [], resend: [], anthropic: [], osm: [] };
const sessions = new Map();
let n = 0;
export const flags = { emailFails: false, webhookDelay: false };

export function sign(payload, secret) {
  const t = Math.floor(Date.now() / 1000);
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex")}`;
}
export async function webhook(app, secret, type, object, id = `evt_${++n}`) {
  const payload = JSON.stringify({ id, object: "event", type, data: { object } });
  const r = await fetch(`${app}/api/stripe/webhook`, { method: "POST", headers: { "stripe-signature": sign(payload, secret) }, body: payload });
  return { status: r.status, body: await r.text(), id };
}

export function startStubs(port, app, secret) {
  const server = http.createServer(async (req, res) => {
    let body = "";
    for await (const c of req) body += c;
    const url = new URL(req.url, `http://localhost:${port}`);
    const json = (o, s = 200) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    const form = new URLSearchParams(body);
    if (url.pathname.startsWith("/v1/") && url.pathname !== "/v1/messages") {
      calls.stripe.push({ method: req.method, path: url.pathname, body, idem: req.headers["idempotency-key"] });
      if (url.pathname === "/v1/checkout/sessions" && req.method === "POST") {
        const id = `cs_test_${++n}`;
        const s = { id, object: "checkout.session", status: "open", payment_status: "unpaid", currency: form.get("line_items[0][price_data][currency]"), amount_total: +form.get("line_items[0][price_data][unit_amount]"), payment_intent: null, metadata: { order_id: form.get("metadata[order_id]") }, url: `http://localhost:${port}/pay/${id}`, success_url: form.get("success_url"), cancel_url: form.get("cancel_url") };
        sessions.set(id, s);
        return json(s);
      }
      const m = url.pathname.match(/^\/v1\/checkout\/sessions\/(\w+)(\/expire)?$/);
      if (m) { const s = sessions.get(m[1]); if (m[2]) { if (s.status !== "open") return json({ error: { type: "invalid_request_error", message: "not open" } }, 400); s.status = "expired"; } return json(s); }
      if (url.pathname === "/v1/refunds") return json({ id: `re_${++n}`, object: "refund", status: "succeeded", amount: +form.get("amount"), payment_intent: form.get("payment_intent") });
      return json({ error: { type: "invalid_request_error", message: "unknown" } }, 404);
    }
    if (url.pathname.startsWith("/pay/")) {
      const s = sessions.get(url.pathname.slice(5));
      if (!url.searchParams.get("go")) { res.writeHead(200, { "content-type": "text/html" }); return res.end(`<h1>Stub payment page</h1><a id="pay" href="?go=1">Pay</a> <a id="cancel" href="${s.cancel_url}">Cancel</a>`); }
      Object.assign(s, { status: "complete", payment_status: "paid", payment_intent: `pi_${++n}` });
      if (!flags.webhookDelay) await webhook(app, secret, "checkout.session.completed", s);
      res.writeHead(302, { location: s.success_url.replace("{CHECKOUT_SESSION_ID}", s.id) });
      return res.end();
    }
    if (url.pathname === "/emails") { calls.resend.push(JSON.parse(body)); return flags.emailFails ? json({ message: "domain not verified" }, 403) : json({ id: "em_1" }); }
    if (url.pathname === "/v1/messages") {
      calls.anthropic.push({ body: JSON.parse(body), beta: req.headers["anthropic-beta"] });
      return json({ id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: "end_turn", stop_sequence: null, content: [{ type: "text", text: "Hi Dana, your logo drafts are on the way." }], usage: { input_tokens: 10, output_tokens: 10 } });
    }
    if (url.pathname === "/search") { calls.osm.push(url.searchParams.get("q")); return json([{ display_name: "Dayton, Montgomery County, Ohio", boundingbox: ["39.69", "39.86", "-84.31", "-84.09"] }]); }
    if (url.pathname === "/overpass") { calls.osm.push(form.get("data")); return json({ elements: [{ type: "node", id: 1, tags: { name: "Lou's Barber Shop", shop: "hairdresser", phone: "+1 937 555 0142", "addr:street": "Main St", "addr:housenumber": "12" } }, { type: "way", id: 2, tags: { name: "Glow Beauty Bar", shop: "beauty" } }, { type: "node", id: 3, tags: { shop: "beauty" } }] }); }
    json({}, 404);
  });
  return new Promise((r) => server.listen(port, () => r({ server, sessions })));
}
