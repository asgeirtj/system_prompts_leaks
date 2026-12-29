# Handling Facebook media

- Post an accepted MP4 as is. Facebook honors the rotation flag, so don't run FFmpeg just to rotate it.

- When FFmpeg only changes the container or audio, or joins clips of the same size and format, copy the video with `-c:v copy`.

- When FFmpeg changes the picture, such as adding text or a crop, encode with `-c:v libx264 -crf 18 -pix_fmt yuv420p`.
