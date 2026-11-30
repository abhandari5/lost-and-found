# Campus Lost & Found

Next.js 16 + Supabase. Students and staff report lost items, post found items, search by keyword, category
and campus place, get alerts for possible matches, and claim items through an ownership check.

## Setup

1. Create a Supabase project.
2. In the Supabase SQL editor, run all of `supabase/migrations/0001_init.sql`.
   It creates the tables, row level security, the claim workflow functions and the `item-photos` storage bucket.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key
   (Project Settings > API). Optionally set `NEXT_PUBLIC_CAMPUS_EMAIL_DOMAIN=twu.edu`.
4. For demos, turn off "Confirm email" under Authentication > Providers > Email so new accounts can sign in right away.
5. `npm install` then `npm run dev`.

Without the env vars the site runs in preview mode: every screen renders, lists are empty, and nothing saves.

## Screens

| Route | What it is |
| --- | --- |
| `/` | Home: search, Report Lost Item, Report Found Item, browse by place, recent found items |
| `/search` | Search results with Found / Lost toggle, category and place filters, removable filter chips |
| `/report/lost`, `/report/found` | Step-by-step report with a review step before sending |
| `/items/[id]` | Item details. Owners of a lost report see possible matches with reasons |
| `/items/[id]/claim` | Claim form: answer the finder's questions |
| `/claims/[id]` | Finder: answers next to private notes, approve or decline, confirm handoff with code. Claimant: progress and pickup code |
| `/activity` | My items: claims to review, my claims, my lost reports, items I found |
| `/alerts` | Match and claim alerts |
| `/how-it-works` | How ownership verification works and who sees what |

## Ownership verification

- The finder writes 1 to 3 questions about details they left out of the public description, plus private notes only they can read.
- A claimant answers the questions. The finder sees the answers next to their private notes and approves or declines.
- Approval creates a 6-character pickup code that only the claimant can read (enforced by row level security).
- At pickup the finder types the code in. The `complete_handoff` database function checks it, marks the item returned and closes other claims.
- Claim status can only change through database functions, so the rules can't be bypassed from the browser.

## Campus data

Campus places and drop-off desks live in `src/lib/constants.ts`. Check the desk names and hours with the offices before a real launch.
