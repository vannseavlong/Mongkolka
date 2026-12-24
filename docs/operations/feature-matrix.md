# Feature matrix and audit

Checked 2026-12-24 against the code on `main` (9922af1). The live sites were not opened for this audit.

## Free and custom
| Feature | Free | Quoted | State in code |
|---|---|---|---|
| Website from an existing template, sections, colours, fonts | Yes | | Works |
| Khmer and English, language switch | Yes | | Works |
| Address `mongkolka.web.app/<name>` | Yes | | Works |
| Guest list, personal invitation links | Yes | | Works |
| RSVP | Yes | | Works; guest count is only plus-one yes or no |
| Guest wishes and photos with approval | Yes | | Works; photos need the couple's Drive connected |
| Budget, checklist, milestones | Yes | | Works |
| Download of the guest list | Yes | | Added in this release |
| Help from an admin inside the couple's site (7 days) | Yes | | Built, not yet proven on real data |
| Storage in the couple's own Google Drive | Yes | | Switched on; required before photos can be uploaded |
| Custom design | | Yes | Request and quote flow added in this release |
| Custom domain | | Yes | Admin can set one; never tested with a real domain |

## Not offered, and not to be promised
Payments, booking a vendor, couple and vendor messages, live chat, couples connecting a domain by themselves, account export or deletion in one step.

## Apps and hosting
| Part | Host | Release | Cost |
|---|---|---|---|
| API | Render, free plan, Singapore | Automatic from `main` | $0 |
| Web, couple, admin, vendor | Firebase Hosting, free plan | By hand: `pnpm deploy:<app>` | $0 |
| Database | Google Sheets | `npx lsdb sync` by hand | $0 |
| Checks | GitHub Actions on a public repository | Automatic | $0 |

These are list prices from the configured plans. The owner should confirm the real bills in Render, Firebase and Google. Support time is **UNKNOWN**: nobody records it yet.

## Risks
| Risk | Effect | State |
|---|---|---|
| Photos were kept on a disk that is wiped after 15 idle minutes | Couples lost photos | Fixed: photos go only to the couple's own Drive, which they must connect first |
| A too-large upload stopped the whole API | All sites down | Fixed in this release |
| Visitor limits counted the proxy instead of the guest | Real guests could be refused | Fixed in this release |
| RSVP message replaced the couple's private notes | Lost notes | Fixed in this release; earlier losses can only be found in version history |
| Invented reviews and contact details on the landing page | Trust | Removed in this release; needs a web deploy |
| Four templates showed a religious "no alcohol" note no couple wrote | Trust | Fixed in this release; needs a web deploy |
| No automated backup, no tested restore | Total loss if the Google account is lost | See `backup-and-restore.md` |
| First visit after idle takes 30 to 60 seconds | Guests leave | Loader exists; a free uptime check is in the backlog |
| One server instance: limits, locks and caches live in memory | Limits growth | Fine for now |
| Around 40 tasks wait in `4-testing` | Unknown quality live | Needs one session with a test couple |

## Numbers we cannot state yet
New couples, share of accounts that publish, page visits, custom requests, cost per couple: **UNKNOWN**. The first three can be read from the admin sheet; the owner decides whether to share them.
