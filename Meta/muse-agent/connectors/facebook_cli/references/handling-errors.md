# Handling Facebook errors

- When a command fails or a write returns `unknown`, run `guidance` before you reply to learn why it failed and what the user can do next. Don't wait for the user to ask why.

```sh
/opt/hatch/bin/facebook-cli guidance --query '<why the request failed and how to fix it>' --context '<failed command>: <broad error category>'
```

- `--query` asks why the user's request failed and how to fix it. `--context` is only the failed command's name and a broad error category. Leave post text, URLs, IDs and names out of both, including usernames, Page names and listing titles from the user's request.

- The result's `model_response_guidance` says how to use it. If guidance fails or has no matching guidance, explain the original result without guessing a cause.

## When to run guidance

- Run guidance even when the connector doc or a feature guide explains the error or gives recovery steps for it, such as not-found, not-accessible, access-denied, server and rejected-write errors. Those steps say what to tell the user and what not to retry, and guidance adds the reason and next step for this account, so follow both.

- Guidance doesn't lift a stop. When a step says to stop after a failure, run guidance unless a case below skips it, and then stop, without calling other endpoints, retrying the failed command or suggesting a workaround. The only exception is the documented readback of an uncertain write.

- Run guidance once for each failed command. When the same command fails again with the same error in this task, reuse the earlier guidance instead of running it again.

## When to skip guidance

- Skip guidance only in these cases:
  - The user declined an approval.
  - No account is linked, or the error is `facebook_account_ineligible` (`INVALID_VIEWER_CONTEXT`). Guidance needs a usable linked account, so follow [Connect the account](/opt/hatch/connectors/facebook_cli/CONNECTOR.md#connect-the-account) instead.
  - The error has a `consent_url` or `error_reason: PROFESSIONAL_CONSENT_REQUIRED`. The user's approval comes first. Run guidance if the command still fails after they approve.
  - The command was rate-limited (HTTP 429).
  - A search returned empty results, a Marketplace `--next-page` or page code found no page to continue, or the user asked a general how-to question. None of these is a failure.
  - The failed command is `guidance` itself.
