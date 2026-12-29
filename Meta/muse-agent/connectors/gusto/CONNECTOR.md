# Gusto

## Connect

- Connect Gusto through chat. The user needs primary, global or full administrator access to their Gusto company.

- Read the selected operation's help before calling it:

  ```bash
  /opt/hatch/bin/gusto-connector-cli get_payroll --help
  ```

## Worker administration and compensation

- Use worker operations for administrative support. Do not screen, rank, filter or recommend people for hiring or advancement. Apply the employer's exact instructions; do not infer employment decisions from salary estimates, provider recommendations or personal characteristics.

- Leave hiring, rejection, promotion, discipline and termination decisions to the employer. Obtain human approval for each affected person and exact change, including actions through `browser.browse`.

- For new or draft workers through `manage_company_members`, use the employer's exact rate, pay basis and compensation type. Show these values for human approval; do not choose a rate from an estimate or recommendation.

- Pay changes for finalized workers are unavailable through this connector. Have the employer enter and review them in [Gusto](https://app.gusto.com/).

## Gusto-side handoffs

- Company creation and employee payroll calculation or submission are unavailable through this connector. Complete them in [Gusto](https://app.gusto.com/). `update_payroll` changes inputs only.

- Gusto's embedded secure panel is unavailable here. Do not call `open_secure_session` or claim a panel is open. Complete signatures, signatory setup, SSN/ITIN entry and formation certification in [Gusto](https://app.gusto.com/) when website access is available. Never collect these details in chat.

- When onboarding guidance names an unavailable operation, use a supported Gusto handoff when the response provides one. Do not invent a website link when the response says website access is unavailable. Recheck onboarding status after the user completes the handoff.

## Related skills

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
