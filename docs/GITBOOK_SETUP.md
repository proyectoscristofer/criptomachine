# GitBook publishing setup — Cripto Machine manual

This project ships four GitBook manuals from one repository:

| Language | Folder | `SUMMARY.md` |
|----------|--------|--------------|
| **Español** | `docs/` | `docs/SUMMARY.md` |
| **English** | `docs/en/` | `docs/en/SUMMARY.md` |
| **Polski** | `docs/pl/` | `docs/pl/SUMMARY.md` |
| **Русский** | `docs/ru/` | `docs/ru/SUMMARY.md` |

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
| Cripto Machine Manual (PL) | `jldX2lduMxbRojHNGQKV` | https://app.gitbook.com/o/XYj9POsK6WJSEwoBFXse/s/jldX2lduMxbRojHNGQKV/ |
| Cripto Machine Manual (RU) | `6czcFKpLaeVv2V9nilfi` | https://app.gitbook.com/o/XYj9POsK6WJSEwoBFXse/s/6czcFKpLaeVv2V9nilfi/ |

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

## Step 2 — Create GitBook spaces

In [CriptoMachine](https://app.gitbook.com/o/XYj9POsK6WJSEwoBFXse/home):

1. **Create space** → title: `Cripto Machine Manual (ES)`
2. **Create space** → title: `Cripto Machine Manual (EN)`
3. **Create space** → title: `Cripto Machine Manual (PL)`
4. **Create space** → title: `Cripto Machine Manual (RU)`
5. Note each space ID from the browser URL (`.../s/<SPACE_ID>/`)

Optional via API (after rotating the token):

```bash
curl -X POST "https://api.gitbook.com/v1/orgs/XYj9POsK6WJSEwoBFXse/spaces" \
  -H "Authorization: Bearer $GITBOOK_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Cripto Machine Manual (ES)"}'
```

Repeat for the English, Polish, and Russian spaces.

**Spaces (PL / RU — create and note IDs):**

| Space | ID | App URL |
|-------|-----|---------|
| Cripto Machine Manual (PL) | `CHANGE_ME` | Create in GitBook, then paste ID here |
| Cripto Machine Manual (RU) | `CHANGE_ME` | Create in GitBook, then paste ID here |

---

## Step 3 — Add GitHub repository secrets

In GitHub: **Settings → Secrets and variables → Actions → New repository secret**

| Secret | Value |
|--------|-------|
| `GITBOOK_API_TOKEN` | New personal access token from GitBook Developer settings |
| `GITBOOK_ORG_ID` | `XYj9POsK6WJSEwoBFXse` |
| `GITBOOK_SPACE_ID_ES` | `6OWftltXfFIeD32gkihm` (Spanish manual) |
| `GITBOOK_SPACE_ID_EN` | `Q0UWxQsOXuse75xudeX9` (English manual) |
| `GITBOOK_SPACE_ID_PL` | `jldX2lduMxbRojHNGQKV` (Polish manual) |
| `GITBOOK_SPACE_ID_RU` | `6czcFKpLaeVv2V9nilfi` (Russian manual) |
| `GITBOOK_GITHUB_PAT` | *(Optional, recommended for private repos)* GitHub fine-grained or classic PAT with **read** access to `machinecripto-ui/meta-crypto-machine`. Used only so GitBook can clone the repo during API import. If omitted, the workflow falls back to the ephemeral Actions `GITHUB_TOKEN`. |

Until space IDs exist, set any missing `GITBOOK_SPACE_ID_*` to `CHANGE_ME`; the workflow will skip those jobs.

Repository secrets page: https://github.com/machinecripto-ui/meta-crypto-machine/settings/secrets/actions

---

## Step 4 — Choose a publish method

### Option A — GitHub Sync (recommended)

Bi-directional sync: every `git push` updates GitBook automatically. No CI token usage after setup.

**Per space** (repeat for ES, EN, PL, and RU):

1. Open the space → **Configure** (top right) → **GitHub Sync**
2. Install the GitBook GitHub app on your account
3. Select repository `meta-crypto-machine`, branch `main`
4. **Initial sync direction:** GitHub → GitBook
5. Set the content root:
   - Spanish space → `docs/`
   - English space → `docs/en/`
   - Polish space → `docs/pl/`
   - Russian space → `docs/ru/`

After Git Sync is active on all spaces, you can disable or ignore the GitHub Actions workflow.

### Option B — GitHub Actions (CI fallback)

Workflow: [`.github/workflows/gitbook-sync.yml`](../.github/workflows/gitbook-sync.yml)

- Triggers on push to `main` when `docs/**` changes
- Calls `POST /v1/spaces/{spaceId}/git/import` for each locale
- Uses secrets only (never embeds the token in the repo)

Use this when Git Sync is not configured yet, or you want deploys gated by CI. **Works for private repos** without the GitBook GitHub app, as long as `GITBOOK_API_TOKEN` and (recommended) `GITBOOK_GITHUB_PAT` are set.

**Manual run:** https://github.com/machinecripto-ui/meta-crypto-machine/actions/workflows/gitbook-sync.yml → **Run workflow**

---

## Step 5 — Verify

1. Edit a page under `docs/`, `docs/en/`, `docs/pl/`, or `docs/ru/`
2. Commit and push to `main`
3. Confirm the matching GitBook space shows the update (via Git Sync or the Actions workflow)
4. Publish the space (or site) in GitBook when ready for public access

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Workflow skipped | Configure `GITBOOK_API_TOKEN` and each `GITBOOK_SPACE_ID_*`; IDs must not be `CHANGE_ME` |
| Import 401/403 | Rotate token; confirm token has access to the org and spaces |
| Wrong content root | ES → `docs/`; EN → `docs/en/`; PL → `docs/pl/`; RU → `docs/ru/` |
| Private repo import fails (Actions) | Add optional `GITBOOK_GITHUB_PAT` (read access to the repo). See section below. |
| Duplicate EN folders | Remove legacy `docs/en/introduction/`, `farm/`, etc. if present; canonical paths are `introduccion/`, `granja/`, … |

### Error: «Authentication failed while fetching repository… Upgrade to newer GitSync»

Este mensaje aparece en la **UI de GitHub Sync** de GitBook (Opción A), no en el workflow de Actions. Suele ocurrir con repos **privados** cuando la app de GitHub de GitBook no tiene permiso sobre el repo o la integración GitSync quedó desactualizada.

**Causa habitual para `machinecripto-ui/meta-crypto-machine` (privado):**

1. La app **GitBook** está instalada en tu cuenta personal, pero el repo vive en la org **`machinecripto-ui`**.
2. La app no tiene acceso explícito al repo privado `meta-crypto-machine`.
3. La org bloquea apps de terceros hasta que un owner las aprueba.
4. GitSync se configuró con una versión antigua de la integración (anterior a 2022) o el token OAuth expiró.

**Solución paso a paso (GitHub Sync UI):**

1. **Comprueba que el repo existe** y que tienes acceso de admin o mantenedor:  
   https://github.com/machinecripto-ui/meta-crypto-machine

2. **Reinstala / actualiza la app GitBook en la org correcta** (no en tu usuario personal si el repo es de la org):  
   https://github.com/organizations/machinecripto-ui/settings/installations  
   - Si ya aparece **GitBook**, abre **Configure**.  
   - Si no aparece, inicia la instalación desde GitBook: abre el space → **Configure** → **GitHub Sync** → instala la app y elige la org **`machinecripto-ui`**.

3. **Concede acceso al repo privado:** en la configuración de la app GitBook, en *Repository access*, elige **Only select repositories** e incluye **`meta-crypto-machine`**, o **All repositories** si lo prefieres. Guarda.

4. **Aprueba la app a nivel de org** (si la org restringe OAuth):  
   https://github.com/organizations/machinecripto-ui/settings/oauth_application_policy  
   Un owner debe permitir **GitBook** (o aprobar la solicitud pendiente en **Third-party access**).

5. **Rota credenciales en GitBook** si el error persiste:  
   - GitBook → **Settings** → desvincula GitHub si hay enlace duplicado (cuenta GitBook distinta a la que usa la org).  
   - En cada space, **Configure** → **GitHub Sync** → desconecta sync antiguo si existe → vuelve a conectar:  
     - ES: https://app.gitbook.com/o/XYj9POsK6WJSEwoBFXse/s/6OWftltXfFIeD32gkihm/ → repo `machinecripto-ui/meta-crypto-machine`, rama `main`, raíz **`docs/`**, dirección **GitHub → GitBook**.  
     - EN: https://app.gitbook.com/o/XYj9POsK6WJSEwoBFXse/s/Q0UWxQsOXuse75xudeX9/ → mismo repo y rama, raíz **`docs/en/`**.

6. Si GitBook sigue pidiendo **«Upgrade to newer GitSync»**, desinstala la integración GitBook/GitSync de la org en GitHub (paso 2), reinstálala desde GitBook y vuelve a enlazar ambos spaces (paso 5). Las integraciones muy antiguas no tienen permisos para repos privados actuales.

**Alternativa sin UI GitSync (recomendada mientras arreglas la app):** usa el workflow **GitBook docs sync** (Opción B). No depende de la app GitBook en GitHub; solo de secrets en Actions.

### Sincronizar repo privado con Actions (sin GitHub Sync UI)

1. Crea un PAT de GitHub con lectura del repo (fine-grained sobre `meta-crypto-machine` o classic con scope `repo` si el repo es privado).
2. Añade secrets en https://github.com/machinecripto-ui/meta-crypto-machine/settings/secrets/actions :
   - `GITBOOK_API_TOKEN` — token de https://app.gitbook.com/account/developer
   - `GITBOOK_SPACE_ID_ES` = `6OWftltXfFIeD32gkihm`
   - `GITBOOK_SPACE_ID_EN` = `Q0UWxQsOXuse75xudeX9`
   - `GITBOOK_SPACE_ID_PL` = `CHANGE_ME` (until Polish space exists)
   - `GITBOOK_SPACE_ID_RU` = `CHANGE_ME` (until Russian space exists)
   - `GITBOOK_GITHUB_PAT` — PAT de GitHub (recomendado para repos privados)
3. **Disparo manual:** https://github.com/machinecripto-ui/meta-crypto-machine/actions/workflows/gitbook-sync.yml → **Run workflow** → branch `main`.
4. **Disparo automático:** cada `push` a `main` que toque `docs/**`.
5. Revisa el log del job: debe responder HTTP 2xx en `POST …/git/import`. Si falla con error de clone, revisa `GITBOOK_GITHUB_PAT`.

Script local equivalente (PowerShell, una sola vez):

```powershell
$env:GH_TOKEN = 'ghp_...'              # PAT con acceso al repo privado
$env:GITBOOK_API_TOKEN = 'gb_api_...'
.\scripts\publish-gitbook.ps1
```

---

## Related files

- [`docs/LANGUAGES.md`](./LANGUAGES.md) — locale layout
- [`docs/.gitbook.yaml`](./.gitbook.yaml) — Spanish space config
- [`docs/en/.gitbook.yaml`](./en/.gitbook.yaml) — English space config
- [`docs/pl/.gitbook.yaml`](./pl/.gitbook.yaml) — Polish space config
- [`docs/ru/.gitbook.yaml`](./ru/.gitbook.yaml) — Russian space config
