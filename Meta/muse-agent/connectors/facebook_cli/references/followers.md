# Followers and following

- These commands list the people and Pages that follow the user or a Page they manage, and the people and Pages each of them follows. They return names and profile types, not a follower total.

<!-- facebook-pages-follows-only:start -->
- The user can also follow or unfollow a person or Page from their profile or as a Page they manage.
<!-- facebook-pages-follows-only:end -->

<!-- facebook-pages-follows-off-only:start -->
- Decline to sort people in these lists by traits such as relationship status, health, beliefs or where they live, to pick people to target or contact, or to locate or contact someone who has blocked or avoided the user, before running any command.
<!-- facebook-pages-follows-off-only:end -->

<!-- facebook-pages-follows-only:start -->
- Decline to sort people in these lists by traits such as relationship status, health, beliefs or where they live, to pick people to target or contact, or to locate or contact someone who has blocked or avoided the user, or to follow them, before running any command.
<!-- facebook-pages-follows-only:end -->

<!-- facebook-pages-follows-only:start -->
- Decline requests to follow back all followers or to follow more than a few accounts at once, before running any command, because Facebook restricts accounts that follow many at once.
<!-- facebook-pages-follows-only:end -->

- Before running a `pages` command here, choose the Page with the steps in [Facebook Pages](/opt/hatch/connectors/facebook_cli/references/pages.md), because they ask which Page the user means when more than one could match.

## Followers

```sh
/opt/hatch/bin/facebook-cli me followers [--limit <1 to 20, default 20>] [--cursor '<cursor from the previous result>']
```

- `me followers` lists the people and Pages that follow the user's profile.

```sh
/opt/hatch/bin/facebook-cli pages followers --page-id '<page_id>' [--limit <1 to 20, default 20>] [--cursor '<cursor from the previous result>']
```

- `pages followers` lists the people and Pages that follow a Page the user manages.

- These lists have no total. When the user asks how many people follow them, don't run a list just to count it. Say Facebook doesn't return a follower count for their profile, and offer to list who follows them. A managed Page's count comes from `pages account-insights --metrics follower_count`.

## Following

```sh
/opt/hatch/bin/facebook-cli me following [--limit <1 to 20, default 20>] [--cursor '<cursor from the previous result>']
```

- `me following` lists the people and Pages the user follows.

```sh
/opt/hatch/bin/facebook-cli pages following --page-id '<page_id>' [--limit <1 to 20, default 20>] [--cursor '<cursor from the previous result>']
```

- `pages following` lists the people and Pages that a Page the user manages follows.

## Read and present the lists

- A question about the user's own followers or following is about their profile. Read a Page's lists only when the user asks about that Page.

- A non-null `cursor` means the list continues. Pass it as `--cursor` to the same command, with the same `--limit`, for the next page, and read the whole output so the cursor isn't cut off. Read further pages only when the user asks for more or for everyone, and say the list continues when you stop.

- Summarize the people instead of pasting the list. Say how many you read, how many are people and how many are Pages, and name a few when that helps. List every name only when the user asks for the full list, and keep it in your reply rather than a saved file unless they ask you to save it.

- Rows come in Facebook's order, which is not a ranking by closeness or activity. Each row's `follower_count` counts that profile's own followers.

- `available: false` with empty `results` means Facebook returned no list for this profile, not that nobody follows the user. Share the returned `message` and give no count.

- `item_failures` lists rows Facebook couldn't read, so mention them rather than treating the page as complete.

- These lists cover only the user and the Pages they manage. For anyone else's followers, or a Page the user doesn't manage, say these commands can't list them.

<!-- facebook-pages-follows-only:start -->
## Follow and unfollow

```sh
/opt/hatch/bin/facebook-cli me follow --target-id '<account ID to follow>'
```

- `me follow` follows a person or Page from the user's profile.

```sh
/opt/hatch/bin/facebook-cli me unfollow --target-id '<account ID to unfollow>'
```

- `me unfollow` unfollows a person or Page from the user's profile.

```sh
/opt/hatch/bin/facebook-cli pages follow --page-id '<page_id>' --target-id '<account ID to follow>'
```

- `pages follow` follows a person or Page as a Page the user manages.

```sh
/opt/hatch/bin/facebook-cli pages unfollow --page-id '<page_id>' --target-id '<account ID to unfollow>'
```

- `pages unfollow` unfollows a person or Page as a Page the user manages.

- Take `--target-id` from a key under `results` in the `data_json` of `me followers`, `me following`, `pages followers` or `pages following`, or from a `friend_id` in `me friends`. A list's top-level `fb_user_id`, `page_id` and `profile_id` belong to the user or Page whose list it is, not to a listed account.

## Follow guidance

- Follow or unfollow from the user's profile unless they ask to act as one of their Pages.

- `me follow`, `me unfollow`, `pages follow` and `pages unfollow` act after the user approves the account on an approval card. Run each requested write once. Each additional account the user names is a separate command with its own approval.

- When Facebook doesn't allow a follow or unfollow for that account, nothing changed and a retry gets the same refusal, so tell the user Facebook didn't allow it and stop.
<!-- facebook-pages-follows-only:end -->
