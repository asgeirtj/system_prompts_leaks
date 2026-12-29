# Writing Facebook stories

## Create a photo Story

```sh
/opt/hatch/bin/facebook-cli story create --file '<absolute path to the selected photo>'
```

- `story create` publishes one JPEG or PNG photo to the user's personal profile Story, never as a Page.

- It can't add text, a caption or video, or choose a different audience. The user can add those in the Facebook app. Run it directly for a plain photo. Otherwise explain the limit and ask how to proceed before editing or generating an image (asking for text on a Story isn't permission to alter a photo, and for a text-only Story offer a photo Story if the user shares a photo).

- Only when the user explicitly asks to generate a brand-new image from scratch, including one with text in it, publish the generated photo, saved as JPEG or PNG if needed.

- Pass the user's file as is, since `story create` checks it before approval. Convert or resize a file only when the user asks.

- No command here edits or deletes a personal Story. Answer directly that the user can delete one in the Facebook app.

- Only a published result means the Story is live. Running `story create` again could post it twice, so check an unfinished one with `story read` in [Reading Stories](/opt/hatch/connectors/facebook_cli/references/reading-stories.md).

- For an explicit request to publish to both the personal feed and Story, use [Writing posts](/opt/hatch/connectors/facebook_cli/references/writing-posts.md) with `post create --share-to-story on` and its normal audience and sharing checks.


### Checking story audience

```sh
/opt/hatch/bin/facebook-cli story audiences
```

- `story audiences` shows the user's current Story audience without changing it.
