# My Poodle

An installable virtual pet that grows up with a real puppy. No build step.

## 1. Put it online
Upload every file here to a GitHub repo. Then go to Settings > Pages > Deploy from a branch > main > / (root).
Open the link on a phone and choose Install app (Android) or Share > Add to Home Screen (iPhone, in Safari).
This alone gives you the full app. Photos stay on each person's phone.

## 2. Send shared photos to your Google Drive (about 5 minutes, once)
1. Open script.google.com > New project. Replace everything in `Code.gs` with `google-drive/Code.gs` from this repo. Save.
2. Project Settings > Script Properties > Add: `ADMIN_PASSWORD` and a password of 12 characters or more. Do not write it in this repo.
3. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Deploy, then approve access.
4. Open the web app link (it ends in `/exec`). It should say the photo box is working. This also creates the folder "My Poodle photos" in your Drive.
5. Put the link in `config.js` as `scriptUrl`, and your name as `makerName`.

Photos arrive in that folder by themselves. See them at `your-link/admin.html`, which checks for new ones every 30 seconds.
If you change the script later: Deploy > Manage deployments > Edit > New version. That keeps the same link.

## Where photos go
Once a Drive is connected, every polaroid is saved to that Google Drive automatically, with its caption, note, date and the puppy's name. There is no switch to turn this off. The Album shows a plain line saying photos are saved to the Drive, so the behaviour is never hidden.

Neither the app nor the admin page can delete from your Drive. To delete a photo, delete it in Google Drive itself.

## Updating
After changing files, raise the number in the first line of `sw.js`, or installed phones keep the old version.

## Limits
- Reminders appear when the app is opened. Use the calendar buttons in Health for alerts while it is closed.
- Clearing browser data removes the app's data. Use Album > Back up or restore.
