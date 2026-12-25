---
name: release-note
description: Write the release note for the players, in the body of a pull request before its merge or on a release already deployed, where the game reads it. Use when a pull request is ready to merge, or when the user asks for a release note.
---

# Release note

Every push to `main` is deployed, then becomes a release. Its note is never committed: the game reads it in the body of the GitHub release. Write it at one of two moments:

- **Before the merge (preferred)**, in the body of the pull request. The release job gathers the notes of all the pull requests merged since the previous release: the title of the newest, and every item once.
- **After the deploy**, on the release itself, when no pull request carried a note or to replace it.

## Steps

1. Read what changed: `gh pr view` and `gh pr diff`, or `git log --first-parent <previous tag>..<tag>` for a release.
2. Keep what a player sees or feels. Drop refactors, tests, CI, docs and tooling. If nothing is left, publish no note and say so.
3. Write the note in the scratchpad directory, never in the repository, with the words of `GLOSSARY.md`:
   ```json
   { "title": { "en": "...", "fr": "..." }, "items": { "en": ["..."], "fr": ["..."] } }
   ```
   - The title takes 2 to 6 words and starts with an emoji.
   - 1 to 6 items, most noticeable first, as many in each language. Each is one short sentence about the game, starts with an emoji and has its key words in `**bold**`.
   - Only `**bold**`, `*italic*` and `` `code` `` (a key to press) are rendered.
   - The French is written for itself, not translated word for word.
4. Show the note to the user and wait for their yes: publishing it is public.
5. Publish it, and fix what the `Style:` warnings report. Publishing again replaces the note.
   ```bash
   node tools/release/publishNote.ts pull <number> <note.json>
   node tools/release/publishNote.ts release <tag> <note.json>
   ```
