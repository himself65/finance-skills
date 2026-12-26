# opencli Twitter Command Reference (Read-Only)

Checked against opencli 2.2.0 (December 2026). For the current flags and columns of any command, run `opencli twitter <command> --help -f json`; it needs no browser.

Contents: Output columns · Extra flags · Write commands to avoid · Export

---

## Output columns

| Command | Columns |
|---|---|
| `timeline`, `search`, `thread` | `id`, `author`, `bio`, `text`, `created_at`, `likes`, `retweets`, `replies`, `views`, `url`, `has_media`, `media_urls`, `card`, `quoted_tweet`, `author_verified` |
| `thread` (additional) | `in_reply_to`, `bookmarks` |
| `search --type people` | `user_id`, `screen_name`, `name`, `bio`, `followers`, `verified`, `url`, `avatar` |
| `tweets` | `id`, `author`, `name`, `created_at`, `is_retweet`, `text`, `likes`, `retweets`, `replies`, `views`, `url`, `has_media`, `media_urls`, `quoted_tweet`, `retweeted_tweet` |
| `list-tweets` | as `tweets`, with `bio` and `card`, without the retweet fields |
| `bookmarks` | `id`, `author`, `text`, `likes`, `retweets`, `bookmarks`, `created_at`, `url`, `has_media`, `media_urls` |
| `article` | `title`, `author`, `content` (Markdown), `url` |
| `trending` | `rank`, `topic`, `category` (no tweet counts) |
| `profile` | `screen_name`, `name`, `bio`, `location`, `url`, `followers`, `following`, `tweets`, `likes`, `verified`, `created_at`, `user_id` |
| `followers` | `screen_name`, `name`, `bio`, `verified` (no follower counts; use `profile` for those) |
| `following` | `screen_name`, `name`, `bio`, `followers`, `verified` |
| `lists` | `id`, `name`, `members`, `followers`, `mode` |
| `notifications` | `id`, `action`, `author`, `text`, `url` |

`trending` follows the account's location settings, so it is not a global or US list.

---

## Extra flags

| Flag | Commands | Effect |
|---|---|---|
| `--product top\|live\|photos\|videos` | `search` | Results tab. `--filter top\|live` is the older alias |
| `--has media\|images\|videos\|links\|replies` | `search` | Keep only tweets with that content |
| `--exclude replies\|retweets\|media\|links` | `search` | Drop tweets of that type |
| `--top-by-engagement N` | `search`, `timeline`, `tweets`, `thread`, `list-tweets`, `bookmarks` | Re-rank the fetched tweets by weighted engagement and keep N. It ranks only what `--limit` fetched |
| `--sort recency\|relevance` | `thread` | Reply order (default `recency`) |
| `--coverage true` | `search`, `timeline`, `tweets`, `thread`, `list-tweets` | Adds a pagination receipt and changes the shape of `data`, so leave it off unless completeness matters |
| `--expand-urls true` | `tweets` | Replace t.co links with the real URLs |

---

## Write commands to avoid

`opencli twitter --help` marks each command `[read]` or `[write]`; never run one marked `[write]`. In 2.2.0 they are `accept`, `block`, `bookmark`, `delete`, `follow`, `follow-batch`, `hide-reply`, `like`, `list-add`, `list-add-batch`, `list-create`, `list-delete`, `list-remove`, `list-remove-batch`, `mute-word`, `post`, `post-thread`, `quote`, `reply`, `reply-dm`, `retweet`, `unblock`, `unbookmark`, `unfollow`, `unlike`, and `unretweet`. (`login` is also marked write because it opens a sign-in window; let the user log in themselves.)

Direct messages are out of scope for this skill.

---

## Export

```bash
opencli twitter search 'AI capex' --limit 50 -f csv > ai_capex.csv
```
