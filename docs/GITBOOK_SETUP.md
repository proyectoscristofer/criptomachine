# GitBook publishing setup — Cripto Machine manual

This project ships two GitBook manuals from one repository:

| Language | Folder | `SUMMARY.md` |
|----------|--------|--------------|
| **Español** | `docs/` | `docs/SUMMARY.md` |
| **English** | `docs/en/` | `docs/en/SUMMARY.md` |

Each locale needs its **own GitBook space** with the matching folder as the content root.

---

## Discovered account (API)

Values below were read from the GitBook API on setup. They are **not secrets**.

| Resource | ID | Name |
|----------|-----|------|
| **User** | `xDC5gETAEueXBtRUiLaAltiF5Pt2` | Cripto Machine |
| **Organization** | `XYj9POsK6WJSEwoBFXse` | CriptoMachine |

**Spaces:**

| Space | ID | App URL |
|-------|-----|---------|
| Cripto Machine Manual (ES) | `6OWftltXfFIeD32gkihm` | https://app.gitbook.com/o/XYj9POsK6WJSEwoBFXse/s/6OWftltXfFIeD32gkihm/ |
| Cripto Machine Manual (EN) | `Q0UWxQsOXuse75xudeX9` | https://app.gitbook.com/o/XYj9POsK6WJSEwoBFXse/s/Q0UWxQsOXuse75xudeX9/ |

---

## Security: rotate your API token

If you pasted a GitBook API token in chat or email, **revoke it now** and create a new one:

1. GitBook → **Settings** → **Developer** → **Personal access tokens**
2. Revoke the exposed token
3. Create a new token
4. Store the new value only as the GitHub secret `GITBOOK_API_TOKEN` (never commit it)

---

## Step 1 — Initialize Git and push to GitHub

A local git repository on `main` includes `docs/` and `.github/` (initial commit). Before GitBook can sync from GitHub, push to a remote:

```bash
cd C:\Users\cristofer\Desktop\meta-crypto-machine
git init
git add docs/ .github/
git commit -m "Add Cripto Machine GitBook manual (ES + EN)"
git branch -M main
git remote add origin https://github.com/<your-user>/meta-crypto-machine.git
git push -u origin main
```

Replace `<your-user>` with your GitHub account or organization.

---

## Step 2 — Create two GitBook spaces

In [CriptoMachine](https://app.gitbook.com/o/XYj9POsK6WJSEwoBFXse/home):

1. **Create space** → title: `Cripto Machine Manual (ES)`
2. **Create space** → title: `Cripto Machine Manual (EN)`
3. Note each space ID from the browser URL (`.../s/<SPACE_ID>/`)

Optional via API (after rotating the token):

```bash
curl -X POST "https://api.gitbook.com/v1/orgs/XYj9POsK6WJSEwoBFXse/spaces" \
  -H "Authorization: Bearer $GITBOOK_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Cripto Machine Manual (ES)"}'
```

Repeat for the English space.

---

## Step 3 — Add GitHub repository secrets

In GitHub: **Settings → Secrets and variables → Actions → New repository secret**

| Secret | Value |
|--------|-------|
| `GITBOOK_API_TOKEN` | New personal access token from GitBook Developer settings |
| `GITBOOK_ORG_ID` | `XYj9POsK6WJSEwoBFXse` |
| `GITBOOK_SPACE_ID_ES` | Space ID for the Spanish manual |
| `GITBOOK_SPACE_ID_EN` | Space ID for the English manual |

Until space IDs exist, you can set `GITBOOK_SPACE_ID_ES` and `GITBOOK_SPACE_ID_EN` to `CHANGE_ME`; the workflow will skip those jobs.

---

## Step 4 — Choose a publish method

### Option A — GitHub Sync (recommended)

Bi-directional sync: every `git push` updates GitBook automatically. No CI token usage after setup.

**Per space** (repeat for ES and EN):

1. Open the space → **Configure** (top right) → **GitHub Sync**
2. Install the GitBook GitHub app on your account
3. Select repository `meta-crypto-machine`, branch `main`
4. **Initial sync direction:** GitHub → GitBook
5. Set the content root:
   - Spanish space → `docs/`
   - English space → `docs/en/`

After Git Sync is active on both spaces, you can disable or ignore the GitHub Actions workflow.

### Option B — GitHub Actions (CI fallback)

Workflow: [`.github/workflows/gitbook-sync.yml`](../.github/workflows/gitbook-sync.yml)

- Triggers on push to `main` when `docs/**` changes
- Calls `POST /v1/spaces/{spaceId}/git/import` for each locale
- Uses secrets only (never embeds the token in the repo)

Use this when Git Sync is not configured yet, or you want deploys gated by CI.

**Manual run:** GitHub → **Actions** → **GitBook docs sync** → **Run workflow**

---

## Step 5 — Verify

1. Edit a page under `docs/` or `docs/en/`
2. Commit and push to `main`
3. Confirm the matching GitBook space shows the update (via Git Sync or the Actions workflow)
4. Publish the space (or site) in GitBook when ready for public access

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Workflow skipped | Add all four secrets; space IDs must not be `CHANGE_ME` |
| Import 401/403 | Rotate token; confirm token has access to the org and spaces |
| Wrong content root | ES space must use `docs/`; EN space must use `docs/en/` |
| Private repo import fails | Workflow uses `github.token`; ensure Actions has read access to the repo |
| Duplicate EN folders | Remove legacy `docs/en/introduction/`, `farm/`, etc. if present; canonical paths are `introduccion/`, `granja/`, … |

---

## Related files

- [`docs/LANGUAGES.md`](./LANGUAGES.md) — locale layout
- [`docs/.gitbook.yaml`](./.gitbook.yaml) — Spanish space config
- [`docs/en/.gitbook.yaml`](./en/.gitbook.yaml) — English space config
