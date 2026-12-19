# YouTube QR Login: Launch Plan for vibe.fm

Goal: let **any visitor** connect their YouTube account by scanning a QR code, at the lowest possible cost.

> Items marked **(verify)** come from general knowledge, not from a page I could read. Confirm them in the Google console or on the host's pricing page before relying on them.

---

## 1. Where we are today

| Area | Status |
|---|---|
| QR login (Google device flow) | Built. Works for **test users only**. |
| Token refresh | Built (the relay swaps the refresh token for a new access token). |
| Paste a YouTube link | Works for everyone, with no login. |
| Spotify | Shows "Coming soon". |
| Privacy policy | Drafted at `public/privacy.html`. Needs two placeholders filled in. |
| Relay (`server/relay.mjs`) | Runs locally only. Needs real hosting. |

The only thing blocking "any user" is Google's rule: apps in **Testing** mode only allow listed test users.

---

## 2. How the login works

1. The visitor clicks **YouTube → Connect with QR code**.
2. The site asks the relay for a device code.
3. The relay asks Google and returns a code plus a sign-in URL.
4. The site shows the QR (the plain Google sign-in URL) and the code.
5. The visitor scans it on their phone, signs in to Google and types the code.
6. The relay keeps checking with Google. When the visitor approves, the relay returns the tokens to the browser.
7. The browser stores the tokens in local storage and loads the visitor's playlists.

The **client secret never reaches the browser**. It stays on the relay.

---

## 3. Plan

### Phase 0: Finish the Testing setup (now)
- [ ] In Google Cloud, enable **YouTube Data API v3**.
- [ ] Create an OAuth client: `https://console.developers.google.com/auth/clients` → **Create Client** → **TVs and Limited Input devices**.
- [ ] Add the scope `youtube.readonly` to the consent screen (Data Access).
- [ ] Add your own account under **Test users**.
- [ ] Copy `.env.example` to `.env` and fill in `GOOGLE_TV_CLIENT_ID` and `GOOGLE_TV_CLIENT_SECRET`.
- [ ] Run `npm run dev` and `npm run relay`, then test the QR login end to end.

### Phase 1: Prepare for verification
- [ ] **Buy a domain** (about $10–15 a year **(verify)**).
- [ ] Fill in `[YOUR NAME OR ORGANIZATION]` and `[YOUR CONTACT EMAIL]` in `public/privacy.html`.
- [ ] Decide the final scope. `youtube.readonly` lets the app read the user's whole YouTube library. If that's more than needed, ask for less, because a narrower request is easier to approve.
- [ ] Record a short **demo video** showing the whole flow: click YouTube, scan the QR, approve, see playlists, play one. It must show the Google consent screen.
- [ ] Write a short justification, for example: "Read-only access to the user's playlists so they can choose one to play in the vibe.fm player. Data is not stored."

### Phase 2: Host it
- [ ] Deploy the site (static) to a free host: Cloudflare Pages, Netlify or Vercel.
- [ ] Deploy the relay. Two options:
  - **A. Serverless (recommended).** Rewrite the 5 relay routes as serverless functions on the same host. This needs no always-on server and has no cold-start delay for an idle server.
  - **B. Small server.** Keep Express on a free tier such as Render. It sleeps when idle, so the first QR login can take 30+ seconds **(verify)**.
- [ ] Put `GOOGLE_TV_CLIENT_ID` and `GOOGLE_TV_CLIENT_SECRET` in the host's **environment variables**. Never commit them.
- [ ] Point your domain at the site. HTTPS must be on.
- [ ] Check that `/api/youtube-qr/*` works on the live domain.

### Phase 3: Verify and publish
- [ ] **Verify domain ownership** in Google Search Console.
- [ ] Consent screen → Branding: app name, logo, support email, homepage URL, **privacy policy URL** (`https://yourdomain/privacy.html`), authorized domain.
- [ ] Consent screen → Audience: **Publish app** (Testing → Production).
- [ ] Submit for verification with the demo video and scope justification.
- [ ] Answer any follow-up questions from Google. Expect days to a few weeks **(verify)**.

### Phase 4: After approval
- [ ] Confirm that an account **not** on the test list can connect and sees no warning.
- [ ] Watch API usage in Google Cloud (the default free quota is about 10,000 units a day **(verify)**).
- [ ] If usage grows, request a quota increase.

---

## 4. Cost

| Item | Cost |
|---|---|
| Google OAuth verification | Free |
| Google Cloud project + YouTube Data API (default quota) | Free |
| Site hosting (Cloudflare Pages / Netlify / Vercel free tier) | Free |
| Relay hosting (serverless free tier) | Free |
| **Domain name** | **About $10–15 a year (verify)** |

**Likely total: about one domain a year.** A domain is needed because Google wants a domain you own for verification. Shared subdomains such as `*.vercel.app` or `*.github.io` are often rejected **(verify in the verification form)**.

**Fully free option:** skip verification, keep the QR login for test users only (up to 100 **(verify)**), and let everyone else paste links.

---

## 5. What to expect while waiting

- **Before approval:** once published, visitors see an "unverified app" warning, and Google caps unverified apps at about 100 users **(verify)**.
- **In Testing mode:** refresh tokens expire after about 7 days **(verify)**, so test users have to scan again weekly.
- **Fallback for everyone else:** pasting a YouTube video or playlist link needs no login and already works.

---

## 6. Risks and how we handle them

| Risk | Handling |
|---|---|
| Google rejects the verification | Read their reasons, fix, resubmit. Narrowing the scope usually helps. |
| Privacy policy doesn't match what the app does | Keep `privacy.html` in sync. If the site ever stores data on a server, update it first. |
| Client secret leaks | Keep it only in host environment variables and `.env`, which is git-ignored. Rotate it in the console if exposed. |
| Free relay host sleeps | Prefer the serverless option. |
| Quota runs out | Cache playlist results in the browser and request a quota increase. |
| Workspace/org accounts blocked (`org_internal`, `admin_policy_enforced`) | Use a personal Google Cloud project. Tell affected users to use a personal account. |
| Google changes menu names or rules | Follow the live console wording. The checklist above names what to find, not the exact button labels. |

---

## 7. Troubleshooting the login

| Symptom | Likely cause | Fix |
|---|---|---|
| 403 `access_denied` | Account not on the Test users list, wrong account on the phone, or Cancel pressed | Add the account under Test users, generate a new QR |
| `invalid_client` | Wrong ID or secret, or wrong client type | Re-copy from the console. The type must be "TVs and Limited Input devices". |
| "Relay is not running" | Relay not started | `npm run relay` |
| "YouTube login is not set up yet" | `.env` missing or empty | Fill in `.env` and restart the relay |
| Code expired | 30-minute limit | Click "Generate new QR" |
| `org_internal` / `admin_policy_enforced` | Organization policy | Use a personal Google Cloud project and account |

---

## 8. Code changes still needed

| Task | File | Notes |
|---|---|---|
| Fill in the privacy policy placeholders | `public/privacy.html` | Name and contact email |
| Move the relay to serverless functions | `server/relay.mjs` → host's functions folder | Same 5 routes: `config`, `init`, `poll`, `refresh` (plus the unused Spotify routes can be dropped) |
| Real recipient for the suggestion form | `src/App.tsx` | Currently `YOUR_EMAIL_HERE` |
| Optional: remove the unused Spotify login code | `src/lib/spotify.ts`, `src/components/SpotifyQrLogin.tsx` | Spotify is "Coming soon" for now |
| Optional: add a short "how we use your data" note in the YouTube panel | `src/App.tsx` | Helps the Google review |

---

## 9. Suggested order

1. Phase 0 (test it yourself)
2. Buy the domain
3. Phase 2 (host the site and relay)
4. Phase 1 leftovers (placeholders, demo video, justification)
5. Phase 3 (verify, publish, submit)
6. Phase 4 (confirm with a non-test account)
