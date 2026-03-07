# Loteria Backend Schema Draft

Last updated: March 7, 2026
Status: Draft for implementation planning (no runtime code implied)

## Goals
- Represent loteria cards once and reuse them everywhere.
- Store player boards for a 4x4 grid.
- Support deterministic card calling (deck order per game).
- Make win checks (`4 in a row`, `4 in a column`, optional diagonals) easy and reliable.

## Core Design Choices
- Use `card_id` as the source of truth in game logic.
- Keep card image metadata in a single catalog table, not duplicated in boards.
- Prefer deriving "marked" cells from called cards; store explicit marks only if needed for audit/UX.

## Proposed Tables

### 1) `loteria_card_catalog`
Master card list (one row per possible loteria card).

Suggested columns:
- `id` UUID PK
- `code` TEXT UNIQUE NOT NULL (`el_gallo`, `la_sirena`, etc.)
- `display_name` TEXT NOT NULL
- `image_key` TEXT NOT NULL (example: `loteria/el_gallo.png`)
- `image_url` TEXT NULL (optional; use if external URLs vary per card)
- `is_active` BOOLEAN NOT NULL DEFAULT `true`
- `created_at` TIMESTAMP NOT NULL
- `updated_at` TIMESTAMP NOT NULL

Notes:
- Prefer `image_key` + a configured CDN/base URL over storing full URLs in board cells.

### 2) `loteria_lobbies`
Pre-game lobby metadata.

Suggested columns:
- `id` UUID PK
- `host_user_id` TEXT NOT NULL
- `status` TEXT NOT NULL (`waiting`, `locked`, `cancelled`)
- `max_players` INT NOT NULL
- `created_at` TIMESTAMP NOT NULL
- `updated_at` TIMESTAMP NOT NULL

### 3) `loteria_lobby_players`
Who joined each lobby.

Suggested columns:
- `id` UUID PK
- `lobby_id` UUID NOT NULL FK -> `loteria_lobbies.id`
- `user_id` TEXT NOT NULL
- `display_name` TEXT NOT NULL
- `joined_at` TIMESTAMP NOT NULL

Constraints:
- UNIQUE (`lobby_id`, `user_id`)

### 4) `loteria_games`
One started match from one lobby.

Suggested columns:
- `id` UUID PK
- `lobby_id` UUID NOT NULL FK -> `loteria_lobbies.id`
- `status` TEXT NOT NULL (`active`, `completed`, `cancelled`)
- `win_rule` TEXT NOT NULL DEFAULT `line_4` (future-safe for variants)
- `started_at` TIMESTAMP NOT NULL
- `completed_at` TIMESTAMP NULL
- `created_at` TIMESTAMP NOT NULL
- `updated_at` TIMESTAMP NOT NULL

### 5) `loteria_game_deck`
Ordered draw sequence for each game.

Suggested columns:
- `id` UUID PK
- `game_id` UUID NOT NULL FK -> `loteria_games.id`
- `draw_index` INT NOT NULL (0-based call order)
- `card_id` UUID NOT NULL FK -> `loteria_card_catalog.id`
- `called_at` TIMESTAMP NULL

Constraints:
- UNIQUE (`game_id`, `draw_index`)
- UNIQUE (`game_id`, `card_id`) for single-use deck cards

### 6) `loteria_game_boards`
One board per player per game.

Suggested columns:
- `id` UUID PK
- `game_id` UUID NOT NULL FK -> `loteria_games.id`
- `user_id` TEXT NOT NULL
- `board_size` INT NOT NULL DEFAULT `4`
- `created_at` TIMESTAMP NOT NULL

Constraints:
- UNIQUE (`game_id`, `user_id`)

### 7) `loteria_game_board_cells`
Card placement per board position.

Suggested columns:
- `id` UUID PK
- `board_id` UUID NOT NULL FK -> `loteria_game_boards.id`
- `cell_index` INT NOT NULL (0..15 for 4x4)
- `row_index` INT NOT NULL (0..3)
- `col_index` INT NOT NULL (0..3)
- `card_id` UUID NOT NULL FK -> `loteria_card_catalog.id`

Constraints:
- UNIQUE (`board_id`, `cell_index`)
- UNIQUE (`board_id`, `card_id`) to avoid duplicate cards on one board
- CHECK (`cell_index` BETWEEN 0 AND 15)

### 8) Optional: `loteria_game_marks`
Use only if product needs explicit "player tapped this cell" history.

Suggested columns:
- `id` UUID PK
- `game_id` UUID NOT NULL FK -> `loteria_games.id`
- `board_id` UUID NOT NULL FK -> `loteria_game_boards.id`
- `user_id` TEXT NOT NULL
- `cell_index` INT NOT NULL
- `card_id` UUID NOT NULL
- `marked_at` TIMESTAMP NOT NULL

Constraints:
- UNIQUE (`board_id`, `cell_index`) if only one persistent mark allowed

## How to Represent Boards in API Responses
- Persist cells as flat positions (`cell_index`), then format into nested arrays for UI if desired.
- Keep each cell payload card-based, not URL-based:

```json
{
  "boardId": "b_123",
  "size": 4,
  "cells": [
    { "cellIndex": 0, "cardId": "c_1", "code": "el_gallo", "displayName": "El Gallo", "imageUrl": "..." }
  ]
}
```

This gives frontend everything needed without duplicating card metadata in multiple tables.

## Win Checking Strategy
- Build a set of called card IDs from `loteria_game_deck` where `called_at IS NOT NULL`.
- For a board, mark positions where board cell `card_id` exists in called set.
- Evaluate win masks for 4x4.

Base masks:
- Rows: `[0,1,2,3]`, `[4,5,6,7]`, `[8,9,10,11]`, `[12,13,14,15]`
- Columns: `[0,4,8,12]`, `[1,5,9,13]`, `[2,6,10,14]`, `[3,7,11,15]`
- Optional diagonals: `[0,5,10,15]`, `[3,6,9,12]`

Implementation note:
- Bitmask approach is fast and simple: map 16 board positions to 16 bits and compare with precomputed win masks.

## Image Storage Guidance
- Recommended: keep image assets in object storage/CDN and store `image_key`.
- Build final URL as `CDN_BASE_URL + image_key`.
- If needed short-term, `image_url` can be populated directly from existing asset paths.

## Seed Data Recommendation
- Maintain a seed source file for full loteria catalog:
  - `code`, `display_name`, `image_key`
- Load once into `loteria_card_catalog`.

## Suggested Implementation Order
1. Create `loteria_card_catalog` and seed it.
2. Implement lobby/game tables.
3. Implement board generation (`loteria_game_boards` + `loteria_game_board_cells`).
4. Implement deck generation and card calling (`loteria_game_deck`).
5. Implement win validation from called cards + board cells.
6. Add optional `loteria_game_marks` only if explicit mark history is required.
