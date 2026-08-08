# tripduo-site

Static Support & Privacy site for the TripDuo app, used as the Support URL
and Privacy Policy URL in App Store Connect.

- `index.html` — Support page (FAQ + contact)
- `privacy.html` — Datenschutzerklärung (Privacy Policy)

## Hosting

This site is hosted on [surge.sh](https://surge.sh) at:

- https://tripduo-support.surge.sh/
- https://tripduo-support.surge.sh/privacy.html

GitHub Pages was considered, but GitHub blocks bots/Actions tokens from
enabling a Pages site for security reasons — only a real, logged-in user
can flip that switch once in the repo Settings UI. surge.sh was used
instead because it can be fully automated from CI with no manual step.

## Deploying

### Manually

```bash
npx surge . tripduo-support.surge.sh
```

You'll be prompted to log in (or create an account) on first use.

### Automatically on push to `main`

Add a `SURGE_TOKEN` repository secret (Settings → Secrets and variables →
Actions) and `.github/workflows/deploy-pages.yml` will redeploy on every
push to `main`. Generate a token with `npx surge token` while logged in
(`npx surge login`).
