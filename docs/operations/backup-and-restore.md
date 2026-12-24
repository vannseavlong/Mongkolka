# Backup and restore

State on 2026-12-24: **no automated backup exists, and no restore has been tested.**

| Data | Where it lives | Protection today | Gap |
|---|---|---|---|
| Couples, users, templates | `MONGKOLKA-admin` Google Sheet | Google version history | Deleting the file or losing the Google account loses everything |
| Guests, sections, wishes | One Google Sheet per couple | Google version history | Same |
| Photos of couples with a connected Drive | The couple's own Google Drive | Theirs | None |
| Photos uploaded before 2026-12-24 without a connected Drive | Disk of the free Render server | None: wiped after 15 idle minutes, a restart or a deploy | Upload again after connecting Drive |
| Accepted RSVPs, wishes and photos not yet written | API memory, for a short moment | Written on a normal shutdown | Lost if the process is killed |

## Manual backup (about 10 minutes, before each release that changes tables and once a month)
1. In Google Drive, copy `MONGKOLKA-admin` and the folder of couple sheets into a folder named `Mongkolka backup YYYY-MM-DD`. Keep it private.
2. Keep the last three. Delete older ones: they hold guests' personal data.

## Restore
- **Wrong edit in one sheet:** File > Version history > restore the version before the change. The API shows it within about 5 minutes.
- **Deleted sheet:** restore it from the Drive bin (30 days). The file id stays the same, so nothing else changes.
- **Lost for good:** a copy has a new file id. Put that id in `actor_sheet_id` of the couple in `couples` and in `users`; for the admin sheet, change `ADMIN_SHEET_ID` on Render.
  Whether the API may open a copied file is **not tested**: its Google permission may cover only files it created. Test this with the demo couple first.

## To do
Test one restore with the demo couple, then automate the monthly copy.
