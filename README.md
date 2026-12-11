# Tikah Tercantik

The app is served as a private Vercel deployment. The PIN is checked by a
server-side API route and is never included in the browser bundle. Successful
login creates a signed, HTTP-only session cookie that expires after seven days.

## Vercel setup

1. Import this GitHub repository into Vercel and deploy it as a Next.js project.
   Visit the Vercel URL to sign in, then choose Tikah or Gibran from the profile
   page. `/login.html` is the only public app page.
2. In Vercel Project Settings > Environment Variables, set:
   - `APP_PIN`: a private four-digit numeric PIN. Four-digit PINs are weak;
     keep the Vercel Firewall rate limit enabled.
   - `SESSION_SECRET`: a private random value of at least 32 bytes. Generate
     one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
3. In Vercel Firewall, add a rate-limit rule for `Request Path` equals
   `/api/login`, with a limit of 5 requests per source IP per 15 minutes and
   action `Deny` or `429`. Enable it for the production deployment.
4. Redeploy after setting the environment variables and firewall rule. Do not
   put either secret in GitHub or share them in chat.
5. If GitHub Pages was enabled for this repository, turn it off. Use the Vercel
   URL only; a static host would bypass the server-side gate.

The project intentionally does not store secrets in the repository. Login
fails closed until the Vercel environment variables are configured.
