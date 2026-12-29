# Joining Facebook groups

- These commands are useful for joining a Facebook group, or for requesting to participate in a public group that requires approval to post or comment. Some groups require users to agree to the group's rules and answer questions that admins have set up. Admins see the answers when they view the request.

- The same `groups join` call works for every group:
  - Private group: it sends a request to join, with the answers to the membership questions. Admins review the request before the user becomes a member.
  - Public group: call the same `groups join`. In some cases, admins require approval for the user to start participating.
  - Public group that requires approval to post or comment: `groups join` only joins by default, and doesn't automatically request to participate if the group requires approval to post or comment, unless `join_requests_participation` is true (below). Tell the user that, and ask whether they also want to request to participate. If they do, ask them the participation questions and add `--request-to-participate` with their answers and the rules agreement; the same call then joins (or asks to join) and requests to participate. For a user who is already a member, `--request-to-participate` only requests to participate.
  - When `join_requests_participation` is true, joining also sends a request to participate, as it does in the Facebook app. Tell the user before they approve.

- `groups join` and `groups cancel-join` aren't available on confidential VMs and return an unavailable error there.

## Join a group

```sh
/opt/hatch/bin/facebook-cli groups details --group-id '<group ID>'
/opt/hatch/bin/facebook-cli groups join --group-id '<group ID>' [--answer '<question ID>=<answer>'] [--choice '<question ID>=<option ID>[,<option ID>...]'] [--agree-to-rules] [--request-to-participate]
```

- If `groups search` doesn't find the group the user would like to join, ask the user for one or two different keywords to search again. If the above still fails to identify the group, ask the user for a link to the group.

- Before `groups join`, run `groups details` with the same `--group-id` to get the group's rules, questions, and the user's current `viewer_join_state` and `viewer_participation_state`. Use them, not the group's privacy, to decide what the user can do next.

- Show the user the group's rules and questions from `groups details`, so they know what they're agreeing to. Then work with the user to answer the questions, and ask whether they agree to the rules. In a public group that requires approval to participate, the questions and rules go with the request to participate, so do this only when the user wants to request to participate.

- `viewer_join_state` returns the user's latest status with the group:
  - `CAN_JOIN`: The user can join.
  - `CAN_REQUEST`: The user can request to join by providing information, but the request may need admin approval.
  - `REQUESTED`: The user already requested to join and is waiting for admins to approve. A repeat `groups join` is refused while the request waits. To change the answers, cancel the request with `groups cancel-join`, then join again.
  - `MEMBER`: The user is already a member of this group. In a public group that requires approval to post or comment, check `viewer_participation_state`, because the user may still need to request to participate.
  - `CANNOT_JOIN_OR_REQUEST`: For unknown reasons, the user can't join at this time.

- `viewer_participation_state` returns whether the user can post in a public group that requires approval to post or comment:
  - `NOT_REQUIRED`: Admins don't approve who can post in this group.
  - `CAN_REQUEST`: The user can request to participate.
  - `REQUESTED`: The user already requested to participate and is waiting for admins to approve.
  - `APPROVED`: The user can post.
  - `CANNOT_REQUEST`: Facebook won't take a request to participate from this account.

## Confirm the outcome

- Once a join request is submitted, invoking `facebook-cli groups details` with the same `--group-id` should return either `REQUESTED` or `MEMBER` in `viewer_join_state`, showing the join request was submitted successfully.

- After `--request-to-participate`, `viewer_participation_state` should also return `REQUESTED` or `APPROVED`, showing the request to participate was submitted.

- The result's `group_name` is the group's name. Use it when you tell the user what happened.

## Cancel a waiting request

```sh
/opt/hatch/bin/facebook-cli groups cancel-join --group-id '<group ID>'
```

- A waiting request can't be changed by joining again, so `groups join` is refused while `viewer_join_state` is `REQUESTED`, and `--request-to-participate` is refused while `viewer_participation_state` is `REQUESTED`. To change the answers, cancel the request with `groups cancel-join`, then run `groups join` again with the full answers.

- If the user asks to edit a waiting request, tell them editing an existing request isn't supported, suggest canceling it and submitting a new request, and ask whether they want to do that.

- Check `groups details` first and cancel only when `viewer_join_state` or `viewer_participation_state` is `REQUESTED`. `groups cancel-join` never removes a member or leaves a group, and it returns `NOTHING_TO_CANCEL` when nothing is waiting, or when the request was approved or withdrawn while the user was approving the card. Nothing is sent then; read `groups details` for the user's new status.

- Canceling a request to join (`viewer_join_state` is `REQUESTED`) withdraws that request. Canceling a request to participate (`viewer_join_state` is `MEMBER` and `viewer_participation_state` is `REQUESTED`) keeps the user's membership.

- The result's `cancelled` says which request was withdrawn, `JOIN_REQUEST` or `PARTICIPATION_REQUEST`, and `viewer_join_state` and `viewer_participation_state` are the user's status afterward.
