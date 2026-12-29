# Prompt for Orca — Multi-Workspace & Memory Orchestration

You are coordinating **ChessyOS v1.0** in Orca. Read `AGENTS.md` and `agents/COORDINATION_BOARD.md` first.

Host reality:
- Acer Aspire A315-56 (Windows 11 Home 26300, 4 logical cores, ~8 GB RAM total, ~678 MB free initially, 20.27 GB disk free).

Tasks:
1. Keep one workspace per agent slice (`kernel-iso`, `shell-ux`, `tests-games`) and avoid launching Docker Desktop + multiple Electron IDEs simultaneously.
2. Run `orca diagnostics memory` before kicking off heavy builds.
3. Track handoffs in `agents/COORDINATION_BOARD.md`.
