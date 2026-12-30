# DueDesk — Student Deadline Hub

A lightweight, offline-first Android deadline hub built for World University of Bangladesh students. Syncs directly with your Moodle calendar export URL (no portal password required), orders tasks by **when you need to start**, and reminds you early enough to finish.

## Direct Download (Android)

👉 **[Download Latest DueDesk APK](https://github.com/jahidulislam69/DueDesk/releases/latest/download/DueDesk.apk)**

- All releases: https://github.com/jahidulislam69/DueDesk/releases
- Report a bug: https://github.com/jahidulislam69/DueDesk/issues/new

## Quick Setup
1. Download and install **DueDesk.apk** on your Android phone.
2. In WUB Moodle (`elearning.org.bd`), open **Calendar → Export calendar**, choose **Events related to courses** + **Recent and next 60 days**, and tap **Get calendar URL**.
3. Paste the URL into DueDesk — your deadlines sync automatically and work offline.

## Publishing a New Update
Bump `APP_VERSION` in `src/config/release.ts`, commit, and push a new version tag:
```bash
git tag v1.0.2
git push origin v1.0.2
```
GitHub Actions automatically builds `DueDesk.apk`, updates the direct download link, and notifies existing DueDesk users that a new update is ready.
