"use client";
import { useEffect, useRef, useState } from "react";
import { readCart, type CartItem } from "../../lib/cart";
import { money } from "../../lib/format";
import Link from "../site-link";

type Zone = { id: string; name: string; countries_json: string; price_cents: number };
type CheckoutReply = { message?: string; authorization_url?: string; retry_same_attempt?: boolean; retry_new_attempt?: boolean };

export default function Checkout() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [country, setCountry] = useState("ZA");
  const [zoneId, setZoneId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const attempt = useRef<{ payload: string; id: string } | null>(null);
  useEffect(() => {
    setItems(readCart());
    fetch("/api/shipping").then(r => r.json()).then((x: unknown) => setZones((x as { zones?: Zone[] }).zones || [])).catch(() => {});
  }, []);
  const codes = [...new Set(["ZA", ...zones.flatMap(z => { try { return JSON.parse(z.countries_json) as string[]; } catch { return []; } })])];
  const eligible = zones.filter(z => { try { return JSON.parse(z.countries_json).includes(country); } catch { return false; } });
  const selected = eligible.find(x => x.id === zoneId);
  const subtotal = items.reduce((n, x) => n + x.price_cents * x.qty, 0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const payload = JSON.stringify({ ...data, country, zoneId, items: items.map(x => ({ id: x.id, qty: x.qty })) });
    if (!attempt.current || attempt.current.payload !== payload) attempt.current = { payload, id: crypto.randomUUID() };
    try {
      for (let retry = 0; retry < 3; retry++) {
        const res = await fetch("/api/checkout", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...JSON.parse(payload), checkoutAttemptId: attempt.current.id }),
        });
        const out = await res.json() as CheckoutReply;
        if (res.ok && out.authorization_url) { window.location.assign(out.authorization_url); return; }
        if (out.retry_same_attempt && retry < 2) {
          await new Promise(resolve => setTimeout(resolve, 2000));
          continue;
        }
        if (out.retry_new_attempt) attempt.current = null;
        setMessage(out.message || "Checkout is unavailable.");
        return;
      }
    } catch { setMessage("Checkout is unavailable right now."); }
    finally { setBusy(false); }
  }

  return <main id="main"><div className="wrap page-intro"><p className="eyebrow">Secure checkout</p><h1>Acquiring<br/><em>the work.</em></h1><p>Details are verified against current stock before you are sent to Paystack's hosted payment page. No account is required.</p></div><section className="wrap section-sm line"><div className="split" style={{alignItems:"start"}}><form className="form-stack" onSubmit={submit}><h2>Your details</h2><label>Full name<input className="field" name="name" required maxLength={100}/></label><label>Email<input className="field" name="email" type="email" required maxLength={200}/></label><label>Address line 1<input className="field" name="address1" required maxLength={200}/></label><label>Address line 2<input className="field" name="address2" maxLength={200}/></label><label>City<input className="field" name="city" required/></label><label>Postal code<input className="field" name="postcode" required/></label><label>Country<select className="field" value={country} onChange={e=>{setCountry(e.target.value);setZoneId("")}}>{codes.map(code=><option value={code} key={code}>{new Intl.DisplayNames(["en"],{type:"region"}).of(code)||code}</option>)}</select></label><label>Shipping option<select className="field" value={zoneId} onChange={e=>setZoneId(e.target.value)} required><option value="">Select an option</option>{eligible.map(z=><option value={z.id} key={z.id}>{z.name} — {money(z.price_cents)}</option>)}</select></label>{!eligible.length&&<p className="notice">No shipping option is configured for this destination yet. Checkout cannot proceed.</p>}<button className="btn" type="submit" disabled={busy||!items.length||!selected}>{busy?"Checking availability…":"Continue to Paystack ↗"}</button><p role="alert" aria-live="polite">{message}</p></form><aside><h3>Your selection</h3>{items.length?items.map(x=><div className="cart-row" key={x.id}><span>{x.title} × {x.qty}</span><span>{money(x.price_cents*x.qty)}</span></div>):<p>Your bag is empty. <Link href="/collections" style={{textDecoration:"underline"}}>Explore works</Link></p>}<p>Subtotal {money(subtotal)}</p><p>Shipping {selected?money(selected.price_cents):"Select an option"}</p><h3>Total {money(subtotal+(selected?.price_cents||0))}</h3><p className="muted">Stock is reserved for 30 minutes after you continue. An order is confirmed only after Paystack confirms the transaction server-side.</p></aside></div></section></main>;
}
