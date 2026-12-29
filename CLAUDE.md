# CLAUDE.md

See [AGENTS.md](./AGENTS.md) for the full ChessyOS v1 contract and host constraints.

## Your Assigned Slice (Claude Code)
Focus on the **real Linux kernel & ISO layer**:
- Audit and refine `linux/chessyos_defconfig.fragment` for real Acer Aspire A315-56 hardware (Intel Iris/UHD i915, Realtek/Intel Wi-Fi firmware notes, NVMe, USB HID) AND QEMU compatibility.
- Harden `linux/init` (error trapping, optional persistent USB nickname partition detection, cleaner tty1/serial handling, framebuffer splash notes using `assets/chessyos-logo.jpg`).
- Verify `build/build-chessyos-iso.sh` handles both UEFI (`grub-efi-amd64-bin`) and legacy BIOS (`grub-pc-bin`) reliably, and keeps intermediate disk usage under 6 GB for this 20 GB-free host.
- Log progress in `agents/COORDINATION_BOARD.md`.
