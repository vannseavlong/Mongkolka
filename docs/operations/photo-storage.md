# Photo storage

Where uploaded photos go (a couple's website images and guest photos), set by `PHOTO_STORAGE` on the API.

| Value | Where files go | Notes |
|---|---|---|
| `local` (default) | The API server's own disk, served from `/uploads/...` | Fine for development. On Render's free plan the disk is wiped on every sleep (15 minutes without traffic), restart and deploy, so photos are lost. |
| `drive` | The platform's own Google Drive, in `Mongkolka uploads/<couple id>/<area>`, served from `/media/platform/...` | Free and permanent. Files stay private in Drive; the API reads them for visitors. |
| `s3` | An S3-compatible bucket such as Cloudflare R2 | Needs the `S3_*` values. |

Any other value stops the API at startup with a message that lists the allowed values.

A couple who connected their own Google Drive always uses that first. The setting above is for everyone else, and for when a couple's own Drive fails.

## Switch it on in Render
`drive` uses the Google account that already holds the platform's sheets. There is no new key, permission or sign-in.

1. Open the API service in Render, then **Environment**.
2. Set `PHOTO_STORAGE` to `drive` and save. Render restarts the API.
3. If the service is managed by the Blueprint, also change the value in `render.yaml`. It says `local` today, and the next Blueprint sync would put that back.

## Check that it worked
1. Use a test couple that has not connected its own Drive, and upload an image in the couple portal.
2. The image address must contain `/media/platform/`. If it contains `/uploads/`, Drive refused the file: look for `[platform-storage]` in the Render logs, which gives the reason.
3. In the platform's Google Drive, the file is in `Mongkolka uploads`.
4. Restart the service in Render. The image must still open.
5. Delete the image in the portal. It must also leave the Drive folder.

## Go back
Set `PHOTO_STORAGE` to `local` (or `s3`). Photos already in Drive still open and can still be deleted. Only new uploads go to the other place.

## Limits
- **Shared space.** Photos use the storage of the platform's Google account (15 GB on a free account), shared with its Gmail and Google Photos. A full account can also stop new sheets from being created, so check the space now and then.
- **When Drive refuses a file**, the photo is saved on the server's disk so the guest's upload still works, and the log says so. On Render's free plan that copy is lost at the next restart.
- **Keep the folder and file names in Drive.** Do not rename, move or delete the `Mongkolka uploads` folders while the API runs; if you must, restart the API afterwards. The start of a file name says which couple owns it, and the API refuses to delete a file without it.
- **First view is slower.** Each first view goes through the API and Google. After that the visitor's browser keeps the image.
- Changing the setting does not move existing files.

## Photos already lost
Photos that Render already wiped cannot be recovered by this change. Their entries remain in the couple's library but the image does not open; delete the entry and upload the photo again. Photos still on the disk are also wiped by the restart that switches the setting on, so save any you need first.
