# Security headers and the framing guard

The app signs wallet transactions, so it must never render inside another site's frame. A
framed copy lets an attacker overlay their own page and line a real "Approve" or "Confirm"
button up under a decoy (clickjacking).

There are two layers. The first needs a one-off AWS change. The second ships with the bundle.

## 1. Response headers (CloudFront) — needs a one-off AWS change

`X-Frame-Options` and CSP `frame-ancestors` only work as HTTP response headers. A `<meta>`
tag cannot carry either, and S3 does not send them, so CloudFront has to.

`cloudfront/security-headers-policy.json` is a CloudFront response headers policy that sends:

| Header | Value | Why |
|---|---|---|
| `X-Frame-Options` | `DENY` | No framing (older browsers) |
| `Content-Security-Policy` | `frame-ancestors 'none'` | No framing (current browsers). This is the only CSP directive set, so it restricts nothing else |
| `X-Content-Type-Options` | `nosniff` | No MIME sniffing of S3 objects |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Do not leak full app URLs to other sites |
| `Strict-Transport-Security` | `max-age=31536000` | HTTPS only. `includeSubDomains` and `preload` are left off on purpose: they would bind every other subdomain of the apex |

Create the policy once:

```bash
aws cloudfront create-response-headers-policy \
  --response-headers-policy-config file://cloudfront/security-headers-policy.json
```

Then attach it to the app distribution (`E1R43V3HMD4UVM`, the id in
`scripts/invalidateCDN.sh`). In the console: CloudFront > Distributions > the distribution >
Behaviors > edit each behaviour > Response headers policy > `phoenix-security-headers` > Save.
Attach it to every behaviour, not only the default one.

Verify after the distribution finishes deploying:

```bash
curl -sI https://phoenixdefi.app/ | grep -i -E "x-frame-options|content-security-policy|x-content-type-options|referrer-policy|strict-transport-security"
```

All five headers should be listed. The landing site (`landing.phoenixdefi.app`) is a separate
distribution and can take the same policy.

Nothing in `yarn deploy` creates or attaches the policy. If the distribution is ever
recreated, attach it again.

## 2. In-page guard (ships with the bundle)

`src/lib/frameGuard.ts`, called from `src/main.tsx`. If the app finds it is not the top-level
window it does not mount React at all, and shows a notice with a link that opens the app in
its own tab. A frame sandboxed without `allow-scripts` cannot run the bundle, so it renders
nothing either.

This is the fallback for wherever the headers are missing. It is not a replacement for them:
headers stop the page loading in a frame at all, before any script runs.

## If a legitimate embed is ever needed

A Safe App, for example, loads the dapp in an iframe on `app.safe.global`. Nothing does that
today (the wallet list in `src/wagmiConfig.tsx` has no Safe connector). To allow one, change
both layers together: list the origin in `frame-ancestors`, drop `X-Frame-Options` (it cannot
allow-list an origin), and teach `isFramed` about the allowed parent. Never allow `*`.
