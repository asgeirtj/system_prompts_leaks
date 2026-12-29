# Facebook Marketplace guidance

- For any Facebook Marketplace request, check the Facebook policies that apply and the user's account status with `guidance --scope policy,profile_status`, so the plan follows Facebook's rules before anything is sent.

```sh
/opt/hatch/bin/facebook-cli guidance --scope policy,profile_status --query '<the Marketplace action you are about to take and the kind of item, such as sell a bottle of wine>' [--context '<the user's high-level goal, such as clearing out old furniture>']
```

- `--query` is the Marketplace action you are about to take and the kind of item, such as sell a bottle of wine. `--context` is optional: the user's high-level goal, such as buying a holiday gift. Leave post text, URLs, IDs and names out of both, including listing titles, seller names and usernames from the user's request.

- When the result has guidance, its `model_response_guidance` says how to use it in your reply and plan. When guidance fails or returns `No guidance available.`, ignore it and continue the original flow.

## When to run the check

- For read-only actions, run the check concurrently with the first one, as a separate command in the same step, not chained in one shell command. When the request clearly might break a Marketplace policy, run the check on its own first and wait for its result.

- For actions that create, change or delete something on Facebook, run the check on its own before the first one, wait for its result, and shape the action from it before sending it for approval.

- Run the check again only when the user's Marketplace goal changes. Otherwise reuse the earlier result.

- A Marketplace command that later fails still gets its own guidance, as [Handling Facebook errors](/opt/hatch/connectors/facebook_cli/references/handling-errors.md) describes.
