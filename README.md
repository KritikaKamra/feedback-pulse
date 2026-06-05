# FeedbackPulse 📊

A tool that analyzes user feedback, stacks insights over time, and helps product managers prioritize what to build or fix next. Works for any cadence — daily, weekly, monthly, or per sprint.

> Built with Next.js, Tailwind, Groq (Llama 3.3), and Supabase. Free to run — no paid AI API required.

---

## Features

- **AI-powered analysis** — paste raw reviews and tickets, get structured themes and PM actions in seconds
- **Helpfulness weighting** — reviews with vote counts (e.g. `[24 helpful votes]`) are weighted in sentiment scoring
- **Weekly sentiment tracking** — positive/negative/neutral % with trend arrows vs previous week
- **Sentiment trend chart** — line chart across all weeks
- **PM Actions board** — ranked feature requests and usability bugs stacked across all weeks
- **Fuzzy deduplication** — new analyses auto-merge into existing matching actions (no duplicates)
- **Status workflow** — toggle actions Open → In Progress → Resolved
- **Export to CSV** — download all PM actions as a spreadsheet
- **Print / PDF** — browser-native print view for sharing with stakeholders
- **Copy as Jira ticket** — one click copies formatted markdown ready to paste into Jira
- **Delete week** — remove a bad or test analysis
- **Toast notifications** — clean feedback for every action
- **Loading skeletons** — polished empty states

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Styling | Tailwind CSS |
| AI | Groq API (`llama-3.3-70b-versatile`) — **free tier** |
| Database | Supabase (PostgreSQL) |
| Charts | Recharts |
| Deploy | Vercel |

---

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/your-username/feedback-pulse.git
cd feedback-pulse
npm install
```

### 2. Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → paste the contents of `supabase-schema.sql` → click **Run**
3. Also run the RLS policies:

```sql
alter table weekly_analyses enable row level security;
alter table pm_actions enable row level security;
create policy "allow all" on weekly_analyses for all using (true) with check (true);
create policy "allow all" on pm_actions for all using (true) with check (true);
```

### 3. Get your API keys

| Key | Where to get it |
|---|---|
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com) → API Keys (free) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon public key |

### 4. Configure environment

```bash
cp .env.local.example .env.local
# Fill in your three keys
```

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deploy to Vercel

```bash
npx vercel --prod
```

Add your three environment variables in Vercel → Settings → Environment Variables.

---

## How it works

1. **Submit feedback** — paste external reviews (App Store, Play Store, Google Reviews) and internal tickets/NPS into the two text areas
2. **Single AI call** — Llama 3.3 analyzes both sources in one request, returning structured JSON with sentiment summary, themes, and PM actions
3. **Merge logic** — new PM actions are fuzzy-matched against existing ones and stacked (not duplicated) across weeks
4. **Browse results** — Tab 1 shows weekly sentiment history; Tab 2 shows all PM actions ranked by total signal count

---

## Helpfulness weighting

For external reviews, include vote counts to weight sentiment scoring:

```
Great app but PDF export is broken [24 helpful votes]
Onboarding is too complex [8 helpful votes]
```

Reviews with more votes carry proportionally more weight in the sentiment percentages.

---

## Intentional design decisions

- **Internal signals are double-counted** — they stack on top of external signals rather than being deduplicated, since identity cannot be validated across sources
- **Fuzzy merge threshold is 60% word overlap** — adjust `fuzzyMatch()` in `app/api/analyze/route.ts` to tune sensitivity
- **Single AI call per submission** — merge logic runs in the API route after the AI returns, not inside the prompt

---

## Not included (intentional scope limits)

The following integrations were deliberately kept out of the initial release to keep the tool simple and self-hostable. Contributions welcome!

- **Slack notifications** — weekly digest or action alerts
- **Play Store API** — auto-pull reviews without manual paste
- **App Store Connect API** — same
- **Google Reviews API** — same
- **Jira integration** — direct ticket creation (currently copy-to-clipboard only)
- **Multi-user auth** — currently single-workspace; Supabase Auth is the natural next step
- **Email digest** — scheduled weekly summary

---

## Contributing

Contributions are welcome! Please open an issue first to discuss what you'd like to change.

```bash
# Fork the repo, then:
git checkout -b feature/your-feature-name
# make your changes
git commit -m "feat: your feature"
git push origin feature/your-feature-name
# open a pull request
```

---

## License

MIT — use it, fork it, build on it.
