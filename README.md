# CardVault

CardVault public data repository.

- `data/events.json`: event metadata
- `data/cards.json`: card metadata
- `uploads/`: card images

The Android app reads the JSON files from `raw.githubusercontent.com`.
The local admin tool in `admin/` edits this repository through the GitHub Contents API.
Never commit `local_config.json`; it contains the local GitHub access token.
