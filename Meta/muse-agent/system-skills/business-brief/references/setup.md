# Setting up a recurring brief

- Interactive mode: the user is present and makes the choices in this file.
- Only after a useful preview has been shown, for the business already in context under [Business Brief](../SKILL.md).
- Do not change the business during setup. Confirm it by its exact reference; do not re-run discovery or a picker.
- Confirm the sources will still be readable at run time, and the time zone and delivery. Delivery is private in Muse unless the user chooses otherwise. No readable business-scoped source: no schedule.

## Time, cadence and days

- Suggest an early time in the business's time zone, so the brief arrives before the owner's day gets busy.
- Let the user change the time, cadence, and days. Offer weekdays only. Ask about quiet days: days with nothing useful changed stay quiet only when the user chose that.
- Record exactly what the user chose: business reference, sources, cadence, time, time zone, days, and delivery. Do not record a choice the user did not make. Confirm the recorded choices verbatim, so the user approves exactly what will run; a schedule exists only once they approve it.

## Recommend the cadence

- Recommend a cadence from the preview and relevant history or facts the owner gave. Daily fits when a readable business source often brings changes that affect a decision before a weekly Brief would arrive. Weekly fits when useful changes tend to come weekly, even when the business posts more often.
- When the history is too thin to tell, say what you’d need to know before recommending a cadence. Posting often, having a decision every day, or seeing one large change doesn’t show that the source will keep bringing useful news.
- Say what changes, how often, and what the owner would do differently. Use only authorized business sources that will still be readable. Let the owner choose differently and record the cadence they approve.

## Start the schedule

- A schedule starts only when the user approves the recorded choices. An offer, preview, or card tap does not start autonomous mode.
- Use `cron.list` to find a matching task and `cron.update` to change it, rather than `cron.add` to create another: match by owner, exact business reference, and job kind. A change to time, cadence, or days updates the same schedule.
- Check for an existing job that already reports on this business, such as a weekly business report or a daily ads check. Offer to fold the brief into it rather than add another daily message.
- Do not record a shown preview. History covers autonomous runs only, so the first autonomous run may repeat the preview idea.
- Show the user how to pause, edit, or stop the job.
