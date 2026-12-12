// POST /api/chat: sends the conversation to Claude as Montique and streams the reply back.
// Needs the ANTHROPIC_API_KEY environment variable set in Netlify.
import { SYSTEM } from "../../lib/system.js";
import { KNOWLEDGE } from "../../lib/knowledge.js";

const MAX_TURNS = 20;
const MAX_CHARS = 2000;
const AGES = { "8-12": "a player aged 8 to 12", "13-18": "a player aged 13 to 18", parent: "a parent of a player" };
const SPORTS = ["basketball", "soccer", "baseball", "multiple"];

const json = (status, obj) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });

const clean = (v, n = 120) => (typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim().slice(0, n) : "");

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const apiKey = Netlify.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json(500, { error: "The coach isn't set up yet: ANTHROPIC_API_KEY is missing." });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "Bad request" }); }

  const accessCode = Netlify.env.get("ACCESS_CODE");
  if (accessCode && clean(body.accessCode, 200) !== accessCode) return json(401, { error: "access_code" });

  // Keep the last turns, user/assistant only, trimmed, starting with a user turn.
  let messages = Array.isArray(body.messages) ? body.messages : [];
  messages = messages
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_TURNS)
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages.at(-1).role !== "user") return json(400, { error: "Send a message first." });

  const p = body.profile || {};
  const who = AGES[p.age] || "someone whose age band is unknown";
  const sport = SPORTS.includes(p.sport) ? (p.sport === "multiple" ? "more than one sport" : p.sport) : "an unknown sport";
  const firstThing = clean(p.firstThing);
  const days = Number.isInteger(p.daysThisWeek) && p.daysThisWeek >= 0 && p.daysThisWeek <= 7 ? p.daysThisWeek : null;
  const context =
    `# This person\nYou are talking with ${who}, who plays ${sport}.` +
    (firstThing ? ` Their current First Thing, as they typed it: "${firstThing}".` : " They haven't set a First Thing yet.") +
    (days !== null ? ` Their tracker shows ${days} of 7 days logged this week.` : "");

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: Netlify.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5-5",
      max_tokens: 700,
      stream: true,
      system: [
        { type: "text", text: SYSTEM + KNOWLEDGE, cache_control: { type: "ephemeral" } },
        { type: "text", text: context },
      ],
      messages,
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    console.error("Anthropic error", upstream.status, detail.slice(0, 500));
    return json(502, { error: "Montique couldn't answer just now. Try again in a minute." });
  }

  return new Response(upstream.body, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-cache" },
  });
};

export const config = { path: "/api/chat" };
