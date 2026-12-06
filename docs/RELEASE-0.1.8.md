# Obligo 0.1.8

- New History page: review actual completion amounts by month and obligation,
  including archived obligations.
- Correct an amount for the previous calendar month only. Currency and completion
  metadata are preserved, and the recurring default stays unchanged.
- Click monthly expense or income totals in Reports to see contributing
  obligations, their recorded amounts, and a reconciled total.

Negative amounts remain expenses; positive amounts remain income. Blank and zero
amounts retain their existing meaning. Current completion/undo, due dates,
dashboard counts, themes, offline storage, and backup/restore are unchanged.
Corrections are included in the existing schema 3 JSON backup format.

Install the signed APK over the existing app to retain local records. Publish
`obligo-0.1.8.apk` and `obligo-0.1.8.apk.sha256` on GitHub with tag `v0.1.8`,
marked Latest. Existing Android installations can then discover the release.
The web PWA receives the change after the Cloudflare deployment and app update.
