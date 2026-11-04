# Obligo 0.1.6 — Android

Completed obligation cards now highlight the actual amount recorded for that
month instead of the recurring default. For example, a default of PKR 40,000
completed at PKR 43,250 displays Expense · PKR 43,250.00, without the competing
default amount. Income and zero amounts are also shown correctly.

Completing without an amount shows "No amount recorded for this month". The
recurring default remains available for future months and after undo.

Install `obligo-0.1.6.apk` over the existing app without uninstalling or clearing
storage. Publish the APK and its `.sha256` checksum under tag `v0.1.6`, marked
Latest. The browser/PWA version updates separately after Cloudflare deployment.
