# Facebook Professional Tools insights

- Use Facebook Professional Tools for the user's own Professional Mode profile and posts.

- Pro Tools reads only the user's own Professional Mode profile.

<!-- facebook-pages-tranche2-monetization-only:start -->
<!-- facebook-pages-tranche2-only:start -->
- For earnings or payouts of a Page the user manages use `pages monetization` instead.
<!-- facebook-pages-tranche2-only:end -->
<!-- facebook-pages-tranche2-monetization-only:end -->

## Read profile insights

```sh
/opt/hatch/bin/facebook-cli pro-tools profile-get [--fields <follower_count,views,unique_viewers,engagement_including_clicks,profile_visits,new_followers,unfollowers,net_followers,engagement,earnings,views_by_follower_status,messaging_conversations,published_content,one_minute_video_views,top_hashtag_count,top_post_format,top_reel_length,top_fans,followers_by_age,followers_by_gender,followers_by_country,followers_by_city,followers_by_age_and_gender,audience_interests,audience_format_preferences,published_content_by_type,video_views_by_upload_type (default: views,unique_viewers)>] [--time-range <last_7d, last_14d, last_28d (the default) or last_90d> | --start-date YYYY-MM-DD --end-date YYYY-MM-DD]
```

## Discover and read own posts

```sh
/opt/hatch/bin/facebook-cli pro-tools post-list [--fields <views,unique_viewers,engagements,engagements_including_clicks,clicks,link_clicks,saves,qualified_views,net_follows,negative_feedback,private_shares,interaction_rate,comment_rate,reaction_rate,share_rate,save_rate,video_view_rate,video_watch_time,video_average_watch_time,video_average_percentage_viewed,video_effective_watch_rate,video_completion_rate,video_hide_rate,video_like_through_rate,video_retention_graph,video_relative_retention_graph,views_by_country,views_by_paid_organic,views_by_follower_status,engagement_by_follower_status,views_by_audio_language,views_by_traffic_source,video_views_by_age_and_gender_bucket,share_breakdown,earnings,earnings_by_program,stars_earnings,unified_program_earnings,quality_signals (default: views,engagements)>] [--limit <1 to 10 (default: 5)>] [--time-range <last_7d, last_14d, last_28d (the default) or last_90d> | --start-date YYYY-MM-DD --end-date YYYY-MM-DD] [--cursor '<returned-cursor>']
/opt/hatch/bin/facebook-cli pro-tools post-get --post-ids '<numeric-id>,<numeric-id>' [--fields <views,unique_viewers,engagements,engagements_including_clicks,clicks,link_clicks,saves,qualified_views,net_follows,negative_feedback,private_shares,interaction_rate,comment_rate,reaction_rate,share_rate,save_rate,video_view_rate,video_watch_time,video_average_watch_time,video_average_percentage_viewed,video_effective_watch_rate,video_completion_rate,video_hide_rate,video_like_through_rate,video_retention_graph,video_relative_retention_graph,views_by_country,views_by_paid_organic,views_by_follower_status,engagement_by_follower_status,views_by_audio_language,views_by_traffic_source,video_views_by_age_and_gender_bucket,share_breakdown,earnings,earnings_by_program,stars_earnings,unified_program_earnings,quality_signals (default: views,engagements)>]
```

- Use `post-list` to discover a user's own posts, then reuse `results[].object_id` for `post-get`.

- The list window selects publication dates, not metric periods.

- Pass returned cursors unchanged. Repeat original fields, limit and publication-window flags unchanged. Cursors expire after 15 minutes.
