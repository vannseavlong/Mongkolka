# Custom domain: how to map a couple's own domain

Goal: `https://vutha-sonita.com` shows the same site as `https://mongkolka.web.app/vutha-sonita`.

Nothing here is automatic. Four places are involved: the **couple**, the **domain provider** (registrar), **Firebase**, and the **admin portal**. Firebase and DNS stay manual on purpose (automating them needs a Hosting API service account).

## Who does what

| Who | Where | What |
|---|---|---|
| Couple | Domain provider | Buys the domain (step 1). Gives you access to DNS, or adds the records you send them (step 4). |
| Couple | Couple portal | Makes sure the website is **published** (step 0). Nothing else: the portal has no domain setting and still shows the `mongkolka.web.app` link. |
| You (admin) | Firebase console | Adds the domain to the `web` Hosting site (step 3). |
| You (admin) | Domain provider DNS | Adds the records Firebase shows (step 4). Or the couple does it. |
| You (admin) | Admin portal | Saves the domain on the couple (step 5). |

## Steps

**0. Check the couple's site is live.** In the admin Couples page, the couple must be `active` and its website `published`. Otherwise the domain shows "Page not found". The admin dialog warns about this.

**1. Couple buys the domain** (any registrar). Ask for the exact name, e.g. `vutha-sonita.com`. Use the bare name: no `https://`, no `www.`, no path.

**2. Decide who edits DNS.** Either the couple gives you registrar access, or you send them the records from step 4 to add themselves.

**3. Firebase console: add the domain.**
1. Project `longcelot-eco-system` > Hosting.
2. Open the **web** site (`mongkolka`, serves `mongkolka.web.app`). Not admin, couple or vendor.
3. Add custom domain > enter `vutha-sonita.com`.
4. Optional: also add `www.vutha-sonita.com` and set it to **redirect** to `vutha-sonita.com`.
5. Firebase shows the DNS records to add. Keep that screen open.

**4. Domain provider: add the DNS records** exactly as Firebase shows them (a TXT record to verify ownership, and the A records for the domain; for `www`, the record Firebase gives). Remove any old A/AAAA/CNAME records on the same name that point elsewhere, or Firebase cannot verify. Propagation takes minutes to hours.

**5. Admin portal: save the domain.**
1. Couples page > row menu > **Custom domain**.
2. Enter `vutha-sonita.com` > Save. The server cleans it (lowercase, strips `https://`, path, `www.`).
3. Errors: `invalid_domain` (bad shape), `reserved_domain` (`*.web.app`, `*.firebaseapp.com`, the platform's own domain), `domain_taken` (another couple already has it).
4. The dialog then shows "Open to test" and the same checklist as this guide. Lookups are cached about a minute.

**6. Wait for the certificate, then test.** Firebase issues the HTTPS certificate after DNS verifies (usually within hours, up to 24). Firebase's Hosting page shows the status. When it says Connected, open `https://vutha-sonita.com`: it should show the couple's site.

## Change or remove a domain
- **Change:** save the new domain in admin (step 5), then do steps 3 and 4 for it. Remove the old domain from Firebase.
- **Remove:** Couples > Custom domain > Remove (two clicks). Then delete the domain in Firebase Hosting and its DNS records. Until then the old domain still reaches our site but shows "Page not found".

## How it works (short)
Firebase serves the same static web app for every connected domain. When the page loads on a host that is not a main host (`localhost`, `*.web.app`, `*.firebaseapp.com`, the platform root domain), the web app calls `/public/api/site-by-domain/<host>`, which finds the couple whose `couples.custom_domain` matches, and renders that couple's site at `/`.

## Known limits
- Link previews (Telegram, Facebook) on a custom domain show the generic Mongkolka image, and the landing page may flash first.
- Sub-pages keep the slug: `vutha-sonita.com/vutha-sonita/gallery`.
- The couple portal still shows the `mongkolka.web.app` link.
- The saved domain is matched exactly. Hand-typed values in the sheet (capitals, `www.`, `https://`) will not match; save through admin.
- Couples cannot set their own domain yet (needs an ownership check).

## Quick troubleshooting
| Symptom | Likely cause |
|---|---|
| "Page not found" on the domain | Couple not `active` + `published`, domain not saved in admin, or saved with a different spelling. Wait a minute for the cache. |
| Browser shows the Firebase "Site not found" or a certificate error | Domain not added to the **web** site in Firebase, DNS not verified yet, or certificate still being issued. |
| Landing page of Mongkolka appears | The host is treated as a main host, or the page has not finished resolving. Reload after a minute. |
| Admin save fails `domain_taken` | Another couple has it. Remove it there first. |

## Before first real use (release)
Set `ROOT_DOMAIN` on the API host to match the web app's `NEXT_PUBLIC_ROOT_DOMAIN`, deploy the API before admin, and check the `custom_domain` column for hand-typed values. Details: `Tasks/3-in-progress/Admin-custom-domain.md`.
