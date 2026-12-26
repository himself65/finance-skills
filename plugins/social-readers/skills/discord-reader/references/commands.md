# opencli Discord Command Reference (Read-Only)

Checked against `@jackwener/opencli@1.8.8`, the last release with the `discord-app` adapter. Prefix every command as shown in `SKILL.md`.

| Command | Flags | Columns |
|---|---|---|
| `status` | — | `Status`, `Url`, `Title` |
| `servers` | — | `Index`, `Server`, `guild_id`, `url` |
| `channels` | — | `Index`, `Channel`, `Type`, `guild_id`, `channel_id`, `url` |
| `members` | — | `Index`, `Name`, `Status` |
| `goto` | `--guild`, `--channel`, `--url`, `--timeout` (default 8 s) | `Status`, `guild_id`, `channel_id`, `url` |
| `read` | `--count` (default 20), `--guild`, `--channel`, `--url` | `Author`, `Time`, `Message`, `channel_id`, `message_id` |
| `threads` | `--limit` (default 30), `--guild`, `--channel`, `--url` | `Index`, `Thread`, `Author`, `Updated`, `Preview`, `guild_id`, `channel_id`, `thread_id`, `url` |
| `thread-read` | `--thread` or `--url`, `--count` (default 20), `--guild`, `--channel` | `Author`, `Time`, `Message`, `channel_id`, `message_id` |
| `search QUERY` | — | `Index`, `Author`, `Message` |

`members` returns a row with `Index` 0 ("No members visible") when the member sidebar is hidden; that is not an empty server.

If port 9232 is taken, use another one in both the Discord launch flags and `OPENCLI_CDP_ENDPOINT`.
