# AGENTS.md — ChessyOS v1 Coordination Contract

This repository is the shared source of truth for **ChessyOS v1.0 ("Blue Cheese Edition")**, coordinated across:
- **Antigravity** (Lead Orchestrator, architecture, AI assets, desktop shell v1, kernel/ISO build scripts)
- **Orca** (`orca.exe`, multi-workspace runtime / memory diagnostics / parallel agent orchestration)
- **Claude Code** (`~/.local/bin/claude.exe`, Linux kernel config audit, BusyBox/initramfs hardening, real-hardware boot checklist)
- **OpenCode** (`opencode.ps1`, Vim modal engine & GitBash command edge-case tests + additional microgames)
- **Freebuff** (Desktop app `@codebufffreebuff-desktop`, UI/UX polish, sound design tweaks, wallpaper gallery & Antistress physics)

## Immutable v1 Product Decisions
1. **Brand**: **ChessyOS** with the AI-generated **blue-cheese microchip** emblem (`assets/chessyos-logo.jpg`).
2. **First-boot intro**: Pokémon-style intro with **Professor Linux** (`assets/professor-linux.jpg`), teaching the user about Linux distros (Debian, Arch, Fedora, Ubuntu, NixOS, Gentoo, Mint, Alpine, ChessyOS).
3. **Locked nickname**: Chosen once during Professor Linux onboarding. Stored immutably in `localStorage` (`chessyos_nickname_locked`) in the graphical shell and `/etc/chessyos-nickname` (`chmod 444`) inside the Linux ISO. No rename button in v1.
4. **Desktop**: Custom windowed OS shell with 3 AI-generated wallpapers inspired by iconic internet wallpapers (`meadow`, `synthwave`, `alpine`).
5. **Tools**: GitBash-style terminal (`bash` + virtual FS + `git` commands + `neofetch`) and modal `vim` editor sharing the same virtual FS.
6. **Games**:
   - **CheeseStress** (Antistress-inspired tactile toys: Bubble Wrap, Newton's Cradle, Zen Sand Garden, Fidget Board, Rain & Chimes).
   - **ChessyWare** (WarioWare + MindWare microgame frenzy with lives, speed-up waves, boss rounds, and 8 microgames).
7. **Real Linux ISO**:
   - `build/Dockerfile` + `build/build-chessyos-iso.sh` download the latest LTS kernel source from `https://www.kernel.org/releases.json`, merge `linux/chessyos_defconfig.fragment`, compile `bzImage`, build static BusyBox, embed `/usr/share/chessyos/`, and package a hybrid BIOS+UEFI ISO (`dist/ChessyOS-v1.0-x86_64.iso`).
   - `scripts/run-vm.ps1` boots the ISO in QEMU.

## Host Reality (Acer Aspire A315-56)
- OS: **Windows 11 Home Single Language** (Build 26300) — *not* Windows 8
- CPU: Intel Ice Lake (4 logical cores, ~1.19 GHz base)
- RAM: 7,981 MB total (~678 MB physically free at initial scan)
- Disk free on `C:`: ~20.27 GB
- Docker Desktop: installed, daemon stopped (WSL2 `docker-desktop` only)
- QEMU / VirtualBox: not yet installed

## Shared Rules
- Keep `app/` zero-build vanilla HTML/CSS/JS so it boots effortlessly inside lightweight Linux webviews/kiosks AND any browser.
- Do not modify another agent's owned files without updating `agents/COORDINATION_BOARD.md`.
- Keep changes small and testable; never break the offline zero-dependency shell.
