# My Poodle

An installable virtual pet that grows up with a real puppy. No build step.

## 1. Put it online
Upload every file here to a GitHub repo. Then go to Settings > Pages > Deploy from a branch > main > / (root).
Open the link on a phone and choose Install app (Android) or Share > Add to Home Screen (iPhone, in Safari).
This alone gives you the full app. Photos stay on each person's phone.

## 2. Turn on the admin photo wall (about 10 minutes, once)
1. Create a project at supabase.com.
2. SQL Editor: paste all of `supabase-setup.sql` and run it.
3. Authentication > Sign In / Providers: turn on **Anonymous sign-ins**. Turning on CAPTCHA would need extra code here.
4. Authentication > Users > Add user: create your own admin email and a strong password.
5. SQL Editor: run the last line of `supabase-setup.sql` with your email in it.
6. Project Settings > API: copy the URL and the anon (publishable) key into `config.js`. Add your name as `makerName`. Never use the service_role or secret key.
7. Upload the changed `config.js`. Your wall is at `your-link/admin.html`.

## What users agree to
After the first photo, the app asks whether to share polaroids with you. Only a yes sends anything: photo, caption, note, date and puppy name.
Turning sharing off deletes the shared copies. Keep this screen: phone permission for the camera is not permission for someone else to see the photos.

## Updating
After changing files, raise the number in the first line of `sw.js`, or installed phones keep the old version.

## Limits
- Reminders appear when the app is opened. Use the calendar buttons in Health for alerts while it is closed.
- Clearing browser data removes the app's data. Use Album > Back up or restore.
