# Creator Marketplace discovery

```sh
/opt/hatch/bin/instagram-cli creator-marketplace-discover --account-id <user_own_fbid>
```

With the optional similarity filter:

```sh
/opt/hatch/bin/instagram-cli creator-marketplace-discover --account-id <user_own_fbid> --similar-to <reference_creator_handle>
```

- `creator-marketplace-discover` finds Creator Marketplace partnership candidates for an eligible brand account. It returns a public `reason` when `eligible` is false. Set the optional and repeatable `--similar-to` flag only when the user names a reference creator. Unresolvable reference handles are ignored.

- `--country` filters the creator's location; `--audience-country` filters the audience's location. Both accept two-letter country codes and can be repeated.

- The returned `creators[]` contain profile fields, partnership information and Marketplace metrics. Discovery order does not establish performance or suitability for a partnership.

- Marketplace metrics have their own periods and estimate status. Interpret each field using its Marketplace meaning, preserving its period and showing the corresponding entry from `metric_disclaimers` alongside the value.

- The creator's own `age` and `gender` are withheld. Do not infer or reconstruct them, or use sensitive personal characteristics to select candidates.
