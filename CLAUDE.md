# Working in this fork

This repository is a **fork** of the open-source project
`vimuston/super-dungeon-crawl`, made to port the game to macOS on Apple
silicon. The original project belongs to someone else.

## Standing rule: no activity in the original repository

**Never do anything in or toward the original repository
(`github.com/vimuston/super-dungeon-crawl`)**, unless the fork's owner
explicitly lifts this rule in a later message. Activity there, even
well-meant, can look like spam to its maintainer and to GitHub.

Forbidden, with no exceptions:

- opening, commenting on or reviewing pull requests there, including from this
  fork (GitHub's "Contribute" and "Open pull request" buttons)
- opening or commenting on issues or discussions, or reacting to them
- pushing, tagging, or starting workflow runs there
- starring, watching, or any other account action on it
- anything that notifies its maintainers: writing their `@name`, or
  referencing their issues or pull requests (`vimuston/super-dungeon-crawl#123`)
  in commit messages, branch names, or anything else pushed to GitHub

Allowed:

- reading and downloading its public code without signing in, which is how
  this fork is kept up to date
- the fork itself (`avid-heave/super-dungeon-crawl`), created once by the
  owner; it shows in the original's fork count, which is expected

If a task seems to need any of the forbidden actions, stop and ask the owner
instead.

## Other conventions for this fork

- Push only to feature branches of this fork, for example
  `macos-apple-silicon`, never to its `main`, unless the owner says so.
- `CLAUDE.md` is listed in the upstream `.gitignore`, so it is tracked here
  with `git add -f`. Leave it out of anything prepared for upstream if the
  rule above is ever lifted.
