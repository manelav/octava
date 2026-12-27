# Octava

Learn chess from pawn to queen. Climb eight worlds, train with puzzles and beat a boss at the end of each one. Standard chess rules, no online games, no real money.

**Status:** in progress. Playable today: 80 puzzles across eight worlds, a daily puzzle, 1,770 practice puzzles matched to your level, and spaced review of the ones you miss. Only the first world is open, because boss games are not built yet. Openings and cosmetics are designed too.

## Run it

Needs Node 22.12 or later.

```bash
cd web
npm ci
npm run dev
```

## Check it

```bash
node .andamio/comprobar.mjs ci
```

This runs the architecture rules, project notes, lint, types, tests with coverage and the production build.

## How it is built

React and TypeScript, installable and usable offline. Chess rules live in a domain layer that knows nothing about React, and a script enforces those boundaries. A Spring Boot server for optional accounts comes later.

Design notes and decisions, in Spanish, are in [`vault/`](vault/00-inicio.md).

## License

GPL-3.0. Puzzles come from the [Lichess database](https://database.lichess.org/#puzzles) (CC0). The Stockfish engine (GPL-3.0) is planned for boss games.
