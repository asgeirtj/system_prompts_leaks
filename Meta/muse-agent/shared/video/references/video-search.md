# Video Search for Remakes

Use this when the user wants to recreate, parody, or join an existing video, such as a trend, meme, or movie scene. Your goal is to find the post where the original clip lives, so your video can match its moves, timing, and framing.

## Find the clip

If the user already provided the clip, use it. Otherwise, start from your brief, which may name the trend and often the creator, song, or date. Your brief, articles, and Know Your Meme describe the clip. Treat them as leads to the post where the video itself lives, such as a TikTok, YouTube, or Instagram post.

Search the platform for the post with `browser.search` and `site:`. For Instagram, Facebook, and Threads posts, use `social.search`, since `browser.open` can't open them.

Open the post and check that it matches what the user described. In your report, name the clip and link to the post.

## Get the video or work from its link

Downloading videos yourself from any platform isn't allowed. If the user didn't attach the clip and your brief says to ask for the source video, ask them to upload it with `media.request_input`, naming the clip and linking to the post you found. If they don't upload it, work from the post's thumbnail, caption, creator, and song, and say in your report that you worked from the link rather than the original file.

Run ffmpeg and ffprobe on the clip, and on anything you fetch, only through `/opt/hatch/bin/run-sandboxed`, declaring each file or folder it reads with `--input` and each it writes with `--output`. Read `/opt/hatch/bin/run-sandboxed --help` once before the first call; it lists the mistakes that make a call fail or lose its output.

## Ask about open choices

If the trend's name covers more than one video, such as different dances to the same song, ask with `media.request_input` which one the user means. Give a few options, each with a link. If you can't find the clip, say so and ask for a link.
