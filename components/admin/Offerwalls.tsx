"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import EarnTile from "@/components/EarnTile";
import { RANKS } from "@/lib/rank";
import { Figure, Group, HAIR, Head, Loading, box, btn, btn2, danger, input, label, list, num, type Act, type SectionProps } from "./ui";

type Wall = {
  id: number; slug: string; name: string; category: "offers" | "surveys"; description: string; enabled: boolean; paused: boolean; min_tier: number; sort: number; logo: string; logo_dark: boolean | null; is_new: boolean;
  app_id: string; secret: string; iframe_url: string; iframe_sig_algo: string; iframe_sig_template: string;
  p_user: string; p_txn: string; p_amount: string; p_usd: string; p_status: string; p_offer: string; reversal_values: string;
  hash_param: string; hash_algo: string; hash_template: string; allowed_ips: string; multiplier: string; max_points_per_usd: string; ok_response: string; postback_query: string;
  stats: { credits: number; reversals: number; net_points: number; revenue_usd: number } | null;
};

const live = (w: Wall) => w.enabled && !w.paused && !!w.app_id;

export default function Offerwalls({ act, tick }: SectionProps) {
  const [walls, setWalls] = useState<Wall[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [name, setName] = useState<string | null>(null); // null = the "add" form is closed
  useEffect(() => { api<{ offerwalls: Wall[] }>("/api/admin/offerwalls").then((d) => setWalls(d.offerwalls)).catch(() => {}); }, [tick]);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    act(async () => {
      const r = await api<{ id: number; slug: string }>("/api/admin/offerwalls", { body: { name } });
      setName(null);
      setOpen(r.id);
      return `Added. Its postback address is /api/postback/${r.slug}.`;
    });
  };

  return (
    <>
      <Head title="Offerwalls" action={name === null && <button type="button" className={btn} onClick={() => setName("")}>Add offerwall</button>}>
        The survey and offer partners on your Earn page. Disabled ones stay visible with a faded logo. You can open a partner from a certain rank only.
      </Head>
      {name !== null && (
        <form onSubmit={add} className={`${box} mb-3 p-4`}>
          <label className={label}>
            Name of the partner
            <input autoFocus className={`${input} mt-1`} placeholder="e.g. BitLabs" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </label>
          <p className="mt-1.5 text-[13px] text-gray-500">It starts hidden. Fill in its settings from the partner&apos;s integration page, then set it to On.</p>
          <div className="mt-3 flex gap-2">
            <button className={btn} disabled={!name.trim()}>Add</button>
            <button type="button" className={btn2} onClick={() => setName(null)}>Cancel</button>
          </div>
        </form>
      )}
      {walls && walls.some(live) && !walls.some((w) => live(w) && !w.min_tier) && (
        <p role="alert" className="mb-3 text-[14px] text-warn">New members have no rank, so they can&apos;t open any partner or earn now. Set at least one to Everyone.</p>
      )}
      {!walls ? <Loading /> : (
        <ul className={list}>
          {walls.map((w) => {
            const noSecret = (w.hash_algo !== "none" || w.iframe_sig_algo !== "none") && !w.secret;
            return (
              <li key={w.id}>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3">
                  <WallLogo w={w} />
                  <div className="min-w-[130px] flex-1">
                    <p className="font-semibold">{w.name}</p>
                    <p className="text-[13px] text-gray-500">{w.category === "surveys" ? "Surveys" : "Offers"}</p>
                  </div>
                  <dl className="grid w-full grid-cols-4 gap-x-4 sm:w-[340px]">
                    <Figure k="Completed">{num(w.stats?.credits ?? 0)}</Figure>
                    <Figure k="Reversed">{num(w.stats?.reversals ?? 0)}</Figure>
                    <Figure k="Points paid">{num(Math.round(w.stats?.net_points ?? 0))}</Figure>
                    <Figure k="Revenue">${(w.stats?.revenue_usd ?? 0).toFixed(2)}</Figure>
                  </dl>
                  <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                    <select
                      aria-label={`${w.name} on the Earn page`}
                      className={`${input} !w-auto !py-1.5`}
                      value={w.paused ? "paused" : w.enabled ? "on" : "off"}
                      onChange={(e) => {
                        const v = e.target.value;
                        act(async () => {
                          const r = await api<{ warning?: string }>(`/api/admin/offerwalls/${w.id}`, { method: "PATCH", body: v === "on" ? { enabled: true, paused: false } : v === "paused" ? { paused: true } : { enabled: false, paused: false } });
                          return r.warning ?? (v === "on" ? `${w.name} is live.` : v === "paused" ? `${w.name} is shown as disabled.` : `${w.name} is hidden.`);
                        });
                      }}
                    >
                      <option value="on">On</option><option value="paused">Disabled</option><option value="off">Hidden</option>
                    </select>
                    <select
                      aria-label={`Rank needed for ${w.name}`}
                      title="Who can open it"
                      className={`${input} !w-auto !py-1.5`}
                      value={w.min_tier}
                      onChange={(e) => {
                        const t = Number(e.target.value);
                        act(async () => {
                          await api(`/api/admin/offerwalls/${w.id}`, { method: "PATCH", body: { min_tier: t } });
                          return t ? `${w.name} opens from ${RANKS[t - 1].name} rank.` : `${w.name} is open to everyone.`;
                        });
                      }}
                    >
                      <option value={0}>Everyone</option>{RANKS.map((r, i) => <option key={r.name} value={i + 1}>{i < 2 ? `From ${r.name}` : r.name}</option>)}
                    </select>
                    <button type="button" className={btn2} aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? null : w.id)}>{open === w.id ? "Close" : "Settings"}</button>
                  </div>
                  {(noSecret || !w.app_id) && (
                    <p className="w-full text-[13px] text-warn">
                      {noSecret ? "Secret key missing: points from this partner are refused until you add it in Settings." : "App id missing: add it in Settings."}
                    </p>
                  )}
                </div>
                {open === w.id && <WallForm w={w} act={act} />}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function WallLogo({ w }: { w: Wall }) {
  const [broken, setBroken] = useState("");
  return (
    <span className="flex h-9 w-[116px] items-center">
      {w.logo && broken !== w.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <span className="flex h-9 max-w-full items-center rounded-lg bg-navy px-2.5"><img src={w.logo} alt="" onError={() => setBroken(w.logo)} className="max-h-6 max-w-full object-contain" style={w.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined} /></span>
      ) : <span className="text-[13px] text-gray-500">No logo</span>}
    </span>
  );
}

const ALGOS = ["none", "md5", "sha1", "sha256", "hmac-sha1", "hmac-sha256"];

function WallForm({ w, act }: { w: Wall; act: Act }) {
  const [f, setF] = useState<Wall>(w);
  const [show, setShow] = useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const postback = `${origin}/api/postback/${w.slug}${f.postback_query ? `?${f.postback_query}` : ""}`;
  const set = (k: keyof Wall) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const field = (k: keyof Wall, text: string, help?: string, type = "text") => (
    <label className={label}>
      {text}
      <input className={`${input} mt-1`} type={type} value={String(f[k] ?? "")} onChange={set(k)} />
      {help && <span className="mt-1 block text-gray-500">{help}</span>}
    </label>
  );
  const algo = (k: "hash_algo" | "iframe_sig_algo", text: string) => (
    <label className={label}>
      {text}
      <select className={`${input} mt-1`} value={f[k]} onChange={set(k)}>{ALGOS.map((a) => <option key={a} value={a}>{a}</option>)}</select>
    </label>
  );
  const toggle = (k: "is_new" | "logo_dark", text: string) => (
    <label className="flex items-center gap-2"><input type="checkbox" checked={!!f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.checked }))} />{text}</label>
  );

  const save = () => act(async () => {
    const body: Record<string, unknown> = {};
    for (const k of Object.keys(f) as (keyof Wall)[]) if (!["id", "slug", "stats", "enabled", "paused", "min_tier"].includes(k) && f[k] !== w[k]) body[k] = f[k];
    if (!Object.keys(body).length) return "Nothing changed.";
    const r = await api<{ warning?: string }>(`/api/admin/offerwalls/${w.id}`, { method: "PATCH", body });
    return r.warning ?? "Saved.";
  });

  return (
    <div className={`space-y-5 border-t ${HAIR} bg-soft px-4 py-4`}>
      <div>
        <p className="font-semibold">Postback URL</p>
        <p className="mt-0.5 text-[13px] text-gray-600">Paste this in the {w.name} dashboard, and set its currency to 1,000 points per $1.</p>
        <div className="mt-2 flex items-start gap-2">
          <code className={`min-w-0 flex-1 break-all rounded-lg border ${HAIR} bg-soft px-3 py-2 text-[13px]`}>{postback}</code>
          <button type="button" className={btn2} onClick={() => navigator.clipboard?.writeText(postback)}>Copy</button>
        </div>
      </div>

      <Group title="Basics">
        {field("name", "Name")}
        <label className={label}>
          Category
          <select className={`${input} mt-1`} value={f.category} onChange={set("category")}><option value="offers">Offers</option><option value="surveys">Surveys</option></select>
        </label>
        {field("description", "Short description (shown to members)")}
        {field("sort", "Order", "Lower shows first", "number")}
      </Group>

      <Group title="On the Earn page">
        <div className="space-y-3">
          {field("logo", "Logo image link", "An https:// link to a PNG or SVG with a transparent background. Empty shows the name.")}
          {toggle("is_new", "Show the New tag")}
          {toggle("logo_dark", "The logo has black or dark text (show it light)")}
        </div>
        <div className="grid w-[270px] max-w-full"><EarnTile w={f} /></div>
      </Group>

      <Group title="Keys">
        {field("app_id", "App or placement id", "TimeWall: your site's oid. CPX: your app_id.")}
        <label className={label}>
          Secret key
          <span className="mt-1 flex gap-2">
            <input className={input} type={show ? "text" : "password"} value={f.secret} onChange={set("secret")} autoComplete="off" />
            <button type="button" className={btn2} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
          </span>
          <span className="mt-1 block text-gray-500">TimeWall: postback secret key. CPX: secure hash.</span>
        </label>
      </Group>

      <details open={!w.iframe_url} className={`border-t ${HAIR} pt-4`}>
        <summary className="cursor-pointer font-semibold hover:text-link">Technical settings</summary>
        <div className="mt-4 space-y-5">
          <Group title="Wall link">
            <div className="sm:col-span-2">{field("iframe_url", "Link members open", "Use {user_id}, {app_id}, {username}, {email} and {sig}.")}</div>
            {algo("iframe_sig_algo", "{sig} hash type")}
            {field("iframe_sig_template", "{sig} is made from", "e.g. {user_id}-{secret}")}
          </Group>
          <Group title="Postback">
            {field("p_user", "User id parameter")}
            {field("p_txn", "Transaction id parameter")}
            {field("p_amount", "Points parameter", "The reward in your points")}
            {field("p_usd", "Revenue (USD) parameter", "Optional, for your stats")}
            {field("p_status", "Status parameter", "Optional")}
            {field("reversal_values", "Status values that mean reversed", "Comma separated. Negative amounts are always reversals.")}
            {field("p_offer", "Offer name parameter", "Optional")}
            {field("multiplier", "Multiplier", "Points × this. Keep 1 if the partner already pays in your points.", "number")}
            {field("max_points_per_usd", "Points-per-$ check", "Refuse postbacks paying more points than revenue × this. 0 = off. Use 1000 when the signature doesn't cover the points (TimeWall).", "number")}
            {field("hash_param", "Signature parameter")}
            {algo("hash_algo", "Signature hash type")}
            {field("ok_response", "Reply on success", "Text the partner expects back")}
            <div className="sm:col-span-2">{field("hash_template", "Signature is made from", "Parameter names in {braces} plus {secret}, e.g. {trans_id}-{secret}")}</div>
            <div className="sm:col-span-2">{field("allowed_ips", "Allowed IPs (optional)", "Comma separated. Leave empty to allow any IP.")}</div>
            <div className="sm:col-span-2">{field("postback_query", "Postback parameters", "The part after ? in the URL above, with the partner's macros")}</div>
          </Group>
        </div>
      </details>

      <div className={`flex justify-between gap-2 border-t ${HAIR} pt-4`}>
        <button type="button" className={btn} onClick={save}>Save settings</button>
        <button type="button" className={danger} onClick={() => confirm(`Delete ${w.name}? This can't be undone.`) && act(async () => { await api(`/api/admin/offerwalls/${w.id}`, { method: "DELETE" }); return "Deleted."; })}>Delete offerwall</button>
      </div>
    </div>
  );
}
