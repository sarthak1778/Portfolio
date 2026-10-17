# Security Notes & Hardening Audit

**Repository**: `sarthak1778/Portfolio`  
**Date**: October 2026  
**Auditor**: Senior Full-Stack Security Audit  
**Status**: Critical source vulnerabilities resolved. Manual secret rotation required.

---

## 1. Vulnerabilities Resolved in Source Code

1. **Eliminated Hardcoded Webhook Secrets in UI and API**:
   - Removed `sarthak-portfolio-sync-key` from [`sync.html`](file:///c:/Users/Sarthak%20Choudhary/Portfolio-1/sync.html), input defaults, sample documentation, and cURL snippets.
   - Replaced all sample secret references with `<YOUR_SYNC_SECRET>`.
2. **Timing-Safe Constant-Time Secret Verification**:
   - Hardened [`api/sync-linkedin.js`](file:///c:/Users/Sarthak%20Choudhary/Portfolio-1/api/sync-linkedin.js) to compare `x-sync-secret` against `process.env.SYNC_SECRET` using `crypto.timingSafeEqual` with buffer length verification.
   - Removed fallback defaults. If `SYNC_SECRET` is unset on the server, the endpoint safely errors with HTTP 500 rather than falling back to an insecure default key.
3. **In-Memory Rate Limiting**:
   - Added sliding-window rate limiting to `/api/sync-linkedin` (max 6 requests per 60 seconds per IP), returning HTTP 429 (`Retry-After: 60`).
4. **Strict Schema & Payload Validation**:
   - Enforced maximum lengths: `title` (1–120 characters), `description` (1–2000 characters).
   - Strict protocol enforcement: URLs must explicitly use `https://`.
   - Technologies array capped to 10 strings, max 40 characters each.
   - Category types restricted to an allowed whitelist (`post`, `milestone`, `certification`, `project`).
   - Maximum body size capped to prevent memory exhaustion attacks.
5. **Session-Scoped Auth Gate for `/sync`**:
   - Replaced unencrypted persistent `localStorage` storage of sync keys with `sessionStorage` and added an explicit "Lock" action.

---

## 2. Git History Secret Audit Results

A search through the git commit history revealed:
* **No active GitHub Personal Access Tokens (`ghp_` or `github_pat_`) were committed** (only placeholder documentation text `ghp_yourGeneratedTokenHere...` was found in `README.md`).
* **The legacy default key (`sarthak-portfolio-sync-key`) exists in past commit history**:
  * Commit `53f19df` (*feat: implement hybrid LinkedIn sync engine*)
  * Commit `37f23e3` (*fix: make resume PDF auto-sync*)

Because commit history is public on GitHub, **you must never reuse the key `sarthak-portfolio-sync-key`**.

---

## 3. Required Manual Actions

### A. Generate and Set a New `SYNC_SECRET` on Vercel
1. Generate a 256-bit secure hex secret in your terminal:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
2. Navigate to **Vercel Dashboard** -> **Your Portfolio Project** -> **Settings** -> **Environment Variables**.
3. Add or update:
   * **Key**: `SYNC_SECRET`
   * **Value**: `<Generated-32-byte-hex-string>`
   * **Target**: Production & Preview

### B. Configure Fine-Grained GitHub Personal Access Token (PAT)
If using the automatic GitHub commit sync flow (`GITHUB_TOKEN`):
1. Navigate to **GitHub Settings** -> **Developer settings** -> **Personal access tokens** -> **Fine-grained tokens**.
2. Click **Generate new token**:
   * **Token name**: `sarthak-portfolio-sync-bot`
   * **Expiration**: 90 days or 1 year
   * **Repository access**: *Only select repositories* -> `sarthak1778/Portfolio`
   * **Permissions**: *Repository permissions* -> **Contents**: **Access: Read and write** (all other permissions: *No access*)
3. Copy the token and set it in Vercel as `GITHUB_TOKEN`.
4. *Do NOT use a classic PAT with `repo` scope (which grants access to all public and private repos).*

### C. Verify Contact Form Keys (Phase 4)
If using Resend for server-side transactional email:
1. Sign up at [Resend](https://resend.com) (free tier: 3,000 emails/month).
2. Create an API key and add it to Vercel:
   * `RESEND_API_KEY`: `re_...`
   * `CONTACT_TO_EMAIL`: `sarthakchoudhary1778@gmail.com`
