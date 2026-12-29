# Prompt for Claude Code — Linux Kernel & Bootable ISO Audit

You are working on **ChessyOS v1.0** in this repository. Read `AGENTS.md` and `CLAUDE.md` first.

Tasks:
1. Audit `linux/chessyos_defconfig.fragment` so it builds a lean `bzImage` (< 12 MB) that boots on both **QEMU** and real **Acer Aspire A315-56** hardware (UEFI, NVMe, USB HID, Intel HDA, simpledrm/efifb/vesafb).
2. Review `linux/init` for POSIX `/bin/sh` (BusyBox ash) edge cases, clean first-boot **Professor Linux** nickname locking (`chmod 444 /etc/chessyos-nickname`), and clear rescue prompt fallback.
3. Verify `build/build-chessyos-iso.sh` keeps disk usage well below the host's ~20 GB free disk (add optional cleanup of extracted source after `bzImage` & BusyBox install).
4. Update your row in `agents/COORDINATION_BOARD.md`.
