# Gap to Game

An AI coach, Montique, for basketball, soccer and baseball players aged 8–18 and their parents.
Players chat with Montique to turn a goal into a weekly plan (Full Rep / Half Rep / One Rep),
then log their days in the **My Week** tracker. A good week is 4 of 7 days.

## What's in here

| Path | What it does |
| --- | --- |
| `public/index.html` | The whole app: chat, weekly tracker and setup. Chat history and the tracker are saved on the user's own device only. |
| `netlify/edge-functions/chat.js` | `/api/chat`. Keeps your API key secret, sends the conversation to Claude as Montique and streams the reply back. |
| `lib/system.js` | Montique's instructions: method, voice, format and safety rules. Edit this to change behaviour. |
| `data/*.csv` | Montique's training Q&A (Coachvox format: `prompt, completion, labels`). |
| `scripts/build-knowledge.mjs` | Turns the CSVs into `lib/knowledge.js`. Netlify runs this on every deploy. |

Only server functions go in `netlify/edge-functions/`. Netlify treats every file there as a function, so helper files live in `lib/`.

## Deploy to Netlify (about 10 minutes)

The app has a server function, so use one of these two ways. Netlify's drag-and-drop "Drop" page does **not** deploy functions.

**Option A: GitHub (recommended, updates automatically)**
1. Create a new GitHub repository and upload everything in this folder.
2. In Netlify: **Add new project → Import an existing project → GitHub**, then pick the repo. The build settings come from `netlify.toml`; leave them as they are.
3. Add the environment variables below, then **Deploys → Trigger deploy**.

**Option B: Netlify CLI**
1. Install Node.js, then run `npm install -g netlify-cli`.
2. In this folder, run `netlify login`, then `netlify init` (create a new project).
3. Add the environment variables, then run `netlify deploy --build --prod`.

## Environment variables

Set these in Netlify under **Project configuration → Environment variables**:

| Name | Required | Value |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Yes | Your key from console.anthropic.com |
| `ACCESS_CODE` | Recommended while testing | Any code you choose. Users enter it once in Settings. Leave it unset to make the app open to anyone with the link. |
| `ANTHROPIC_MODEL` | No | Defaults to `claude-sonnet-5-5`. Set `claude-haiku-5-5` for lower cost. |

**Protect your bill:** anyone who can open the app can spend your API credit. Keep `ACCESS_CODE` set until launch, and set a monthly spend limit in the Anthropic Console.

## Updating Montique

- **New or changed Q&A:** edit or add CSVs in `data/` (columns `prompt`, `completion`, and optionally `labels`), then redeploy.
- **Behaviour, voice or safety rules:** edit `lib/system.js`, then redeploy.

## Before launch

- The safety rules in `lib/system.js` should be reviewed by someone with youth sports medicine or safeguarding experience.
- The app collects no names or accounts, but it's used by minors. Have privacy terms that cover your audience. In the US, check COPPA requirements for users under 13.
- Test as a 10-year-old, a 16-year-old and a parent, including the hard questions (pain, head knocks, weight, quitting, feeling low).
