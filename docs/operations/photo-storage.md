# Photo storage

Every uploaded photo (a couple's website images and their guests' photos) is saved in **the couple's own Google Drive**, in a `Mongkolka` folder (or `Mongkolka photos`, when Google does not let the app add to an older `Mongkolka` folder). Nothing goes to the platform's Drive (owner decision, 2026-12-24).

| Situation | What happens to a new photo |
|---|---|
| Couple connected their Drive | Saved in their Drive, shown on the site through `/media/<couple id>/<file id>` |
| Not connected, or Google stopped our access | Refused. The couple is asked to connect; guests read that photo sharing is off |
| Drive refuses it (for example, it is full) | Refused with "try again". It is never saved on the server, whose disk is wiped after 15 idle minutes |
| Server without `DRIVE_TOKEN_KEY` (local development) | Saved by the `PHOTO_STORAGE` driver: `local` or `s3` |

Photos uploaded before this rule stay where they are. Their addresses keep working for as long as the file exists.

## What the server needs
`DRIVE_TOKEN_KEY` (`openssl rand -base64 32`), `DRIVE_GOOGLE_REDIRECT_URI` (`<API address>/couple/api/drive/callback`, also listed in the Google OAuth client), the Google Drive API switched on, and the `couple_drive_connections` table (`npx lsdb sync`). Changing the key without `DRIVE_TOKEN_KEY_PREV` disconnects every couple.

Google app status matters: while the OAuth app is in **Testing**, [Google ends each connection after 7 days](https://developers.google.com/identity/protocols/oauth2#expiration). It must be **In production** for couples to stay connected.

## Check that it works (one test couple)
1. In the couple portal, open **Storage** and connect a Google account.
2. Upload an image. Its address must contain `/media/`, and the file must be in the `Mongkolka` folder of that Drive.
3. Restart the API on Render. The image must still open.
4. Delete it in the portal. It must also leave the Drive folder.
5. Disconnect and try to upload: the portal must ask to connect.
