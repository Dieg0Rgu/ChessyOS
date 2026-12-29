# 🧀 ChessyOS v1.0 — Blue Cheese Edition

Tu propio sistema operativo Linux experimental armado desde cero:
- **Logo IA**: chip/microprocesador de queso azul (`assets/chessyos-logo.jpg`).
- **Intro estilo Pokémon**: **Professor Linux** (`assets/professor-linux.jpg`) te enseña el mundo de las distros y te pide tu **nickname permanente** (bloqueado en `localStorage` y en `/etc/chessyos-nickname` con `chmod 444` en la ISO).
- **Escritorio personalizado**: 3 wallpapers generados por IA recreando clásicos de internet (`wallpaper-meadow.jpg`, `wallpaper-synthwave.jpg`, `wallpaper-alpine.jpg`), menú inicio, barra de tareas, ventanas arrastrables y licencia Trainer.
- **GitBash + Vim**: terminal con VFS persistente, comandos bash, `git init/status/add/commit/log/branch/checkout`, `neofetch`, y editor **Vim modal** (`Normal`, `Insert`, `Visual`, `:w`, `:wq`, `:set nu`, `dd`, `yy`, `p`, `u`).
- **CheeseStress** (inspirado en *Antistress*): burbujas, cuna de Newton física, jardín Zen con rastrillo, panel Fidget y lluvia + campanas pentatónicas.
- **ChessyWare** (inspirado en *WarioWare* + *MindWare*): 8 microjuegos frenéticos con vidas, aceleración progresiva y récord local.
- **Pipeline real de Linux (`kernel.org` LTS → ISO arrancable BIOS/UEFI)** en `build/` + `linux/` + `scripts/build-iso.ps1` + `scripts/run-vm.ps1`.
- **Kit de coordinación multi-agente** para **Orca**, **Claude Code**, **OpenCode** y **Freebuff** en `AGENTS.md`, `CLAUDE.md`, `opencode.json`, `agents/` y `scripts/dispatch-agents.ps1`.

## 1. Probar la interfaz v1 inmediatamente
Abre [app/index.html](app/index.html) en tu navegador (funciona offline, sin instalar dependencias).

## 2. Compilar el kernel real de `kernel.org` y generar la ISO
> Nota del equipo detectado: **Acer Aspire A315-56 · Windows 11 Home (Build 26300) · 4 hilos · ~8 GB RAM (~678 MB libres al inicio) · 20.27 GB libres en C:**.
> Antes de compilar, cierra apps pesadas para liberar RAM, enciende **Docker Desktop**, y ejecuta:
```powershell
.\scripts\build-iso.ps1 -KernelSeries 6.12 -Jobs 2
```
Esto descarga el tarball LTS real desde `https://www.kernel.org/releases.json`, aplica `linux/chessyos_defconfig.fragment`, compila `bzImage`, arma BusyBox estático + `/init` de Professor Linux + tus assets, y escribe `dist/ChessyOS-v1.0-x86_64.iso` (híbrida BIOS + UEFI para PC real o VM).

## 3. Encender la ISO en una máquina virtual (QEMU)
Instala QEMU una sola vez:
```powershell
winget install --id SoftwareFreedomConservancy.QEMU -e
```
Luego arranca ChessyOS:
```powershell
.\scripts\run-vm.ps1
```

## 4. Coordinar con Orca, Claude Code, OpenCode y Freebuff
Vista previa de los comandos listos para cada agente:
```powershell
.\scripts\dispatch-agents.ps1
```
O ejecuta uno específico con `-Run -Target claude` / `opencode` / `orca`.
Para **Freebuff** (app de escritorio sin CLI), abre esta carpeta en Freebuff y pega el prompt de `agents/prompts/freebuff.md`.
