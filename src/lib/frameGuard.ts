/**
 * In-page clickjacking guard.
 *
 * The real defence is the response headers in `cloudfront/security-headers-policy.json`
 * (`X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'`), which
 * only CloudFront can send: a `<meta>` tag cannot carry either. This guard is the fallback
 * that ships with the bundle itself, so the app is protected even where those headers are
 * missing (a new distribution, a misconfigured behaviour, a mirror of the build).
 *
 * A page that signs wallet transactions must never render inside someone else's frame: an
 * attacker can overlay their own page and line a real "Approve" or "Confirm" button up
 * under a decoy. When the app finds itself framed it does not mount at all.
 *
 * See docs/SECURITY_HEADERS.md.
 */

/** True when this window is not the top-level browsing context. */
export function isFramed(win: Pick<Window, 'self' | 'top'> = window): boolean {
  try {
    return win.top !== win.self;
  } catch {
    // Reading `top` can throw for a cross-origin parent in some engines. Only a framed
    // page can hit that, so treat it as framed.
    return true;
  }
}

/** Replace the app with a plain notice and a link that opens it at the top level. */
export function renderFramedNotice(root: HTMLElement, href: string = window.location.href): void {
  root.textContent = '';
  const box = document.createElement('div');
  box.setAttribute('role', 'alert');
  box.style.cssText =
    'font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 16px;text-align:center;color:#e5e5e5';
  const text = document.createElement('p');
  text.textContent =
    'For your safety, Phoenix does not run inside another website. Open it in its own tab to continue.';
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Open Phoenix';
  link.style.cssText = 'color:#ff7a1a;font-weight:600';
  box.append(text, link);
  root.append(box);
}
