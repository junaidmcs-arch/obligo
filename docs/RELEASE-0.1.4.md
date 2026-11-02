# Obligo 0.1.4 — Android

## What's new

- Overview now shows completed obligations out of the current month's total,
  with a progress bar and remaining count.
- Complete opens a dialog with an optional actual amount: positive for expenses,
  negative for income. Mobile-friendly buttons change the sign.
- Reports shows monthly income and expenses, with a year filter and separate
  currency totals. Archived completions retain their recorded amounts.
- Undo removes the completion's amount from reports. Existing completions without
  amounts are preserved and never assigned estimated spending.
- JSON backups preserve completion amounts. Older backups remain supported;
  new backups require version 0.1.4 or later to restore.

## Updating

Install `obligo-0.1.4.apk` over the existing app without uninstalling or clearing
storage. Publish the APK and its `.sha256` checksum under tag `v0.1.4`, marked
Latest. Existing installations can then find the release at startup when online.

The browser/PWA version deploys separately through Cloudflare. Reopen online and
accept the app's update prompt after deployment completes.
