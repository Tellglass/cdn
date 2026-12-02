# CDN setup (copy this to another project)

How Disrupted serves static assets via a separate GitHub repo → Cloudflare R2. Use this as a blueprint for another app. This file is self-contained — no other docs required.

## Goal

- Keep CSS/JS/images/fonts **out** of the app git repo
- Serve them from a CDN domain in production
- Use local files in development (same folder layout)

## Architecture

Two repos:

| Repo | Role |
|------|------|
| **App** | Application code. Gitignores `/public/cdn` |
| **CDN** | All static files. Cloned into `public/cdn` on the app machine |

```
Edit files in public/cdn/
        ↓
git push → CDN repo (main)
        ↓
GitHub Action → sync to Cloudflare R2
        ↓
https://cdn.yourdomain.com/...
```

Production loads from R2. Development loads from the local clone under `public/cdn`.

---

## 1. Cloudflare R2

1. Create an **R2 bucket** (e.g. `myapp-cdn`)
2. Create an **R2 API token** with read/write on that bucket  
   Note: Access Key ID + Secret Access Key + Account ID
3. Attach a **custom domain** to the bucket (e.g. `cdn.yourdomain.com`)
4. Optional: edge/browser cache ~1 day. To force refresh: purge cache or change filenames

---

## 2. CDN GitHub repo

Create a repo whose **root** is the asset tree (not nested under `public/cdn` in git).

Example layout:

```
css/
fonts/
fontawesome/
img/
js/
README.md
CDN.md
.github/workflows/r2-sync.yml
```

### Workflow: `.github/workflows/r2-sync.yml`

```yaml
name: Sync to Cloudflare R2

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v3

      - name: Sync to R2
        uses: jakejarvis/s3-sync-action@master
        with:
          args: --acl public-read --delete --follow-symlinks --exclude '.git/*' --exclude '.github/*' --exclude '.gitignore'
        env:
          AWS_S3_BUCKET: ${{ secrets.R2_BUCKET }}
          AWS_ACCESS_KEY_ID: ${{ secrets.R2_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.R2_SECRET_ACCESS_KEY }}
          AWS_REGION: auto
          AWS_S3_ENDPOINT: https://${{ secrets.R2_ACCOUNT_ID }}.r2.cloudflarestorage.com
```

### GitHub Actions secrets (CDN repo)

| Secret | Value |
|--------|--------|
| `R2_BUCKET` | Bucket name |
| `R2_ACCESS_KEY_ID` | R2 token access key |
| `R2_SECRET_ACCESS_KEY` | R2 token secret |
| `R2_ACCOUNT_ID` | Cloudflare account ID |

`--delete` keeps R2 in sync with the repo (removed files leave R2). Sync excludes `.git` / `.github`.

---

## 3. App repo wiring (CodeIgniter 4 example)

### Gitignore

```
/public/cdn
```

### Clone CDN into the app tree

```bash
git clone https://github.com/YOU/your-cdn.git public/cdn
```

Work on assets inside that folder; commit/push from there (separate remote).

### Config (`app/Config/App.php`)

```php
public string $cdnBaseURL = 'https://cdn.yourdomain.com/';
```

### Helper (`app/Helpers/asset_helper.php`)

Autoload it (e.g. `'asset'` in `app/Config/Autoload.php` → `$helpers`).

```php
<?php

if (!function_exists('cdn_url')) {
    function cdn_url(string $path): string
    {
        $env = env('CI_ENVIRONMENT');
        $cdn = rtrim(config('App')->cdnBaseURL ?? base_url(), '/');

        if ($env === 'development') {
            return base_url('cdn/' . $path);
        }

        return $cdn . '/' . ltrim($path, '/');
    }
}
```

Behavior:

- `CI_ENVIRONMENT=development` → `https://local-app/cdn/...`
- anything else (production) → `https://cdn.yourdomain.com/...`

### Views

Always use the helper — never hardcode CDN or `/cdn/` paths:

```php
<link rel="stylesheet" href="<?= cdn_url('css/site.css') ?>" />
<script src="<?= cdn_url('js/app.js') ?>"></script>
<img src="<?= cdn_url('img/logo.svg') ?>" alt="">
```

### Emails / absolute URLs

If mail clients must load images/fonts, use `cdnBaseURL` directly (always CDN), not `cdn_url()`, so development still points at a public URL:

```php
$cdn = rtrim(config('App')->cdnBaseURL, '/') . '/';
$logo = $cdn . 'img/email/logo.png';
```

---

## 4. Day-to-day workflow

1. Edit files under `public/cdn/`
2. `git commit` + `git push` **inside that folder** (CDN repo `main`)
3. Wait for GitHub Action → R2 updates (usually near-instant)
4. Push app changes that reference new paths **after** (or together with) the CDN push

**Rule:** CDN first, then app — especially when PHP/HTML points at new filenames.

### Cache note

R2 sync is fast; browser/edge cache may be ~**1 day**. Visitors can see old CSS/JS until expiry, purge, or a new filename.

---

## 5. Checklist for a new project

- [ ] R2 bucket + API token + custom domain
- [ ] Empty CDN GitHub repo with folder layout + `r2-sync.yml`
- [ ] Secrets set on the CDN repo
- [ ] App gitignores `/public/cdn`
- [ ] Clone CDN repo into `public/cdn`
- [ ] `cdnBaseURL` in app config
- [ ] `cdn_url()` helper + autoload
- [ ] Replace hardcoded asset paths with `cdn_url(...)`
- [ ] Test: development serves local files; production (or staging with non-development env) hits the CDN domain
- [ ] Push a test file to CDN `main` and confirm it appears on `https://cdn.yourdomain.com/...`

---

## Reference (Disrupted)

- This repo: https://github.com/Scampi-ml/disrupted-city-cdn
- Live CDN: https://cdn.disrupted.city/
- On the game machine, app `public/cdn` is a clone of this repo
- App gitignores `/public/cdn`
- App uses `cdn_url()` (dev → local `/cdn/...`, prod → this CDN)
- App config key: `cdnBaseURL` = `https://cdn.disrupted.city/`
