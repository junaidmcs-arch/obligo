# Monthly progress and reports

Overview shows completed obligations out of those eligible for the current local
calendar month. Future starts and archived pending obligations are excluded.
Completions made this month for this month's obligations remain counted if the
obligation is subsequently archived. The progress calculation resets each month.

## Complete with an optional amount

Click Complete on Overview or Obligations. The dialog prefills the obligation's
saved amount, if one is set (including zero). Review it, change it, or clear it
before saving. If no amount is set, the field stays blank. Nothing is recorded
until you choose Save completion; edits here do not change the recurring amount.

- Positive numbers, such as `2500` or `+2500`, record income.
- Negative numbers, such as `-5000`, record an expense.
- Zero records no income or expense. Blank still completes the obligation.
- Expense/Income buttons let mobile users change the sign without a minus key.
- Enter a three-letter currency code when recording an amount. The dialog uses
  the obligation's currency, or PKR by default; it can be changed before saving.
- Amounts support two decimal places, from -99,999,999.99 to 99,999,999.99.

Cancel does not write anything. Storage errors keep the dialog and entered values
available for retry. Duplicate completion requests do not overwrite saved amounts.
Undo removes the completion and its amount from the report; complete again to
correct an amount for the currently eligible occurrence.

Completed obligation cards highlight the actual recorded amount for the displayed
month, replacing the recurring default. If completed without an amount, the card
says no amount was recorded. Undo or a new pending month shows the default again;
the recurring amount itself is unchanged.

## Read reports

Open Reports in the navigation. Month cards show expense and income totals for
each currency, newest first. Use Year to view older periods. Values for income
are displayed as positive totals even though income is entered with a plus sign.

Reports use the obligation's year/month, not the date the Complete button was
pressed. Completing December early in November appears under December. Currencies
are never converted or combined. Months with completions but no amounts explain
that no amounts were recorded; these are not inferred from estimates.

Click an expense or income total to see the obligations contributing to it.
Details use the same month and currency as the selected total and include archived
obligations. Each row shows its recorded signed amount; the total reconciles to
the summary. Zero and blank amounts do not count as expenses or income.

## Review history and correct last month

Open History in the navigation to see completed obligations by month, newest first.
Filter by Month or Obligation to compare recorded amounts over time. Archived
obligations remain visible; blank amounts are shown as "No amount recorded".

Only the **previous local calendar month** offers Edit amount. For example,
throughout December 2026 you may correct November 2026; in January 2027 you may
correct December 2026. This uses the obligation period, not the date the completion
was saved. All other periods are read-only in History. The existing current-month
Complete/Undo flow is unchanged.

Edit amount starts with the actual recorded value. Change the signed amount,
enter zero, or clear the optional field. Currency stays fixed to the recorded
currency; for a previously blank amount, the obligation currency (or PKR) is used.
Saving updates the report totals and details immediately without changing the
recurring default, completion status/date, notes, or archived state. The service
checks the allowed month again on save, including after a month rollover.
Cancel leaves the saved amount intact; failed saves retain the input for retry.

Archived obligations keep their completed history. Changing a recurring estimate
or currency does not change previous completion amounts. Reports update after
completion, undo, amount correction, or backup restore and work offline.

Settings → Backup & restore includes the amounts in schema 3 JSON backups.
Older schema 1 and 2 backups still restore. Update all devices to 0.1.7 or later before
restoring a new backup. This adds local tracking only: no payments are processed,
and no banking integration, analytics, or cloud synchronization is introduced.

Saved recurring amounts prefill as negative expenses. Select + Income for income.
Existing recorded amounts are migrated to the new sign convention without changing report meaning.
