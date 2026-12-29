/* ChessyOS v1 — Window Manager, Desktop Shell, Wallpapers, Trainer Card & Agents Hub */
(function (global) {
  const WALLPAPERS = [
    { id: 'meadow', label: 'Colinas Bliss IA', file: '../assets/wallpaper-meadow.jpg' },
    { id: 'synthwave', label: 'Synthwave Horizon IA', file: '../assets/wallpaper-synthwave.jpg' },
    { id: 'alpine', label: 'Cumbre Alpina IA', file: '../assets/wallpaper-alpine.jpg' }
  ];

  function createDesktop() {
    const deskScreen = document.getElementById('desktop-screen');
    const wallLayer = document.getElementById('wallpaper-layer');
    const winLayer = document.getElementById('windows-layer');
    const taskWins = document.getElementById('taskbar-windows');
    const startBtn = document.getElementById('start-btn');
    const startMenu = document.getElementById('start-menu');
    const startUser = document.getElementById('start-user-label');
    const trayNick = document.getElementById('tray-nick');
    const trayNickText = document.getElementById('tray-nick-text');
    const trayAudio = document.getElementById('tray-audio');
    const trayClock = document.getElementById('tray-clock');
    const replayBtn = document.getElementById('replay-prof-btn');

    let zTop = 10;
    let winCounter = 0;
    const openWins = new Map();

    function nick() {
      return localStorage.getItem(ChessyBoot.LOCK_KEY) || 'trainer';
    }

    function setWallpaper(id) {
      const found = WALLPAPERS.find((w) => w.id === id) || WALLPAPERS[1];
      wallLayer.style.backgroundImage = `url('${found.file}')`;
      localStorage.setItem('chessyos_wallpaper', found.id);
    }

    function refreshIdentity() {
      const n = nick();
      trayNickText.textContent = n;
      startUser.textContent = `${n} (bloqueado 🔒)`;
    }

    function updateClock() {
      const d = new Date();
      trayClock.textContent = d.toTimeString().slice(0, 5);
    }

    function closeStartMenu() {
      startMenu.classList.add('hidden');
      startBtn.setAttribute('aria-expanded', 'false');
    }

    function focusWindow(id) {
      openWins.forEach((info, wid) => {
        info.el.classList.toggle('focused', wid === id);
        info.chip.classList.toggle('active', wid === id && !info.el.classList.contains('minimized'));
      });
      const target = openWins.get(id);
      if (target) {
        target.el.classList.remove('minimized');
        target.el.style.zIndex = String(++zTop);
        target.chip.classList.add('active');
      }
    }

    function makeWindow(appId, title, width, height, builder) {
      const id = `${appId}-${++winCounter}`;
      const el = document.createElement('section');
      el.className = 'win focused';
      const offset = ((winCounter - 1) % 6) * 26;
      const w = Math.min(width, Math.max(320, window.innerWidth - 40));
      const h = Math.min(height, Math.max(260, window.innerHeight - 90));
      el.style.width = w + 'px';
      el.style.height = h + 'px';
      el.style.left = Math.min(126 + offset, Math.max(8, window.innerWidth - w - 12)) + 'px';
      el.style.top = Math.min(26 + offset, Math.max(8, window.innerHeight - h - 62)) + 'px';
      el.style.zIndex = String(++zTop);

      el.innerHTML = `
        <header class="win-header">
          <div class="win-title">${title}</div>
          <div class="win-actions">
            <button type="button" class="win-btn min" title="Minimizar">_</button>
            <button type="button" class="win-btn max" title="Maximizar">□</button>
            <button type="button" class="win-btn close" title="Cerrar">×</button>
          </div>
        </header>
        <div class="win-body"></div>
      `;

      const header = el.querySelector('.win-header');
      const body = el.querySelector('.win-body');

      // Drag logic
      header.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button') || el.classList.contains('maximized')) return;
        focusWindow(id);
        const sx = e.clientX;
        const sy = e.clientY;
        const sl = parseInt(el.style.left, 10) || 0;
        const st = parseInt(el.style.top, 10) || 0;
        const onMove = (ev) => {
          el.style.left = Math.max(-80, Math.min(window.innerWidth - 100, sl + ev.clientX - sx)) + 'px';
          el.style.top = Math.max(0, Math.min(window.innerHeight - 90, st + ev.clientY - sy)) + 'px';
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });

      el.addEventListener('pointerdown', () => focusWindow(id));

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'task-chip active';
      chip.textContent = title;
      chip.addEventListener('click', () => {
        if (el.classList.contains('minimized') || !el.classList.contains('focused')) {
          focusWindow(id);
        } else {
          el.classList.add('minimized');
          chip.classList.remove('active');
        }
      });

      let dispose = null;

      el.querySelector('.min').addEventListener('click', () => {
        el.classList.add('minimized');
        chip.classList.remove('active');
      });
      el.querySelector('.max').addEventListener('click', () => {
        el.classList.toggle('maximized');
        focusWindow(id);
      });
      el.querySelector('.close').addEventListener('click', () => {
        if (typeof dispose === 'function') dispose();
        el.remove();
        chip.remove();
        openWins.delete(id);
      });

      winLayer.appendChild(el);
      taskWins.appendChild(chip);
      openWins.set(id, { el, chip, appId });
      focusWindow(id);
      dispose = builder(body);
    }

    const desktopApi = {
      openWindow(appId, opts = {}) {
        closeStartMenu();
        ChessyAudio.click(true);

        switch (appId) {
          case 'terminal':
            makeWindow('terminal', '>_ GitBash — ChessyOS', 680, 420, (body) =>
              createTerminalApp(body, desktopApi)
            );
            break;
          case 'vim':
            makeWindow('vim', `Vi — ${opts.filePath || 'notas.txt'}`, 640, 420, (body) =>
              createVimApp(body, opts.filePath)
            );
            break;
          case 'antistress':
            makeWindow('antistress', '🫧 CheeseStress', 560, 420, (body) =>
              createAntistressApp(body)
            );
            break;
          case 'chessyware':
            makeWindow('chessyware', '⚡ ChessyWare', 520, 430, (body) =>
              createChessyWareApp(body)
            );
            break;
          case 'wallpapers':
            makeWindow('wallpapers', '🖼 Wallpapers IA', 580, 340, (body) => {
              const cur = localStorage.getItem('chessyos_wallpaper') || 'synthwave';
              body.innerHTML = `<div class="panel-pad"><p style="margin:0;color:var(--text-muted);font-size:0.86rem;">Fondos generados por IA recreando clásicos icónicos de internet:</p><div class="wall-grid"></div></div>`;
              const grid = body.querySelector('.wall-grid');
              WALLPAPERS.forEach((w) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'wall-card' + (w.id === cur ? ' active' : '');
                btn.innerHTML = `<img src="${w.file}" alt="${w.label}" /><div>${w.label}</div>`;
                btn.addEventListener('click', () => {
                  setWallpaper(w.id);
                  grid.querySelectorAll('.wall-card').forEach((c) => c.classList.remove('active'));
                  btn.classList.add('active');
                  ChessyAudio.confirm();
                });
                grid.appendChild(btn);
              });
            });
            break;
          case 'trainer':
            makeWindow('trainer', '🪪 Licencia ChessyOS', 490, 290, (body) => {
              const n = nick();
              body.innerHTML = `
                <div class="panel-pad">
                  <div class="trainer-card">
                    <img src="../assets/chessyos-logo.jpg" alt="Chip de queso azul" />
                    <div class="trainer-meta">
                      <h3>${n}</h3>
                      <p><strong>Sistema:</strong> ChessyOS v1.0 (Blue Cheese)</p>
                      <p><strong>Archivo:</strong> <code>/etc/chessyos-nickname</code></p>
                      <p><strong>Guía:</strong> Professor Linux (LTS kernel.org)</p>
                      <span class="lock-pill">🔒 Nickname permanente — no editable</span>
                    </div>
                  </div>
                </div>
              `;
            });
            break;
          case 'agents':
            makeWindow('agents', '🤖 Coordinación Multi-Agente', 580, 430, (body) => {
              body.innerHTML = `
                <div class="panel-pad">
                  <p style="margin:0;color:var(--text-muted);font-size:0.84rem;">
                    Tu repo <strong>ChessyOs</strong> incluye contratos y prompts listos para coordinar todas tus apps de IA:
                  </p>
                  <div class="agent-row">
                    <div><strong>Antigravity</strong><small>Lead Orchestrator, assets IA, shell v1, Docker/ISO builder</small></div>
                    <span class="badge-ready badge-active">ACTIVO</span>
                  </div>
                  <div class="agent-row">
                    <div><strong>Claude Code</strong><small>~/.local/bin/claude.exe — Auditoría kernel.org + Acer A315-56</small></div>
                    <span class="badge-ready">LISTO</span>
                  </div>
                  <div class="agent-row">
                    <div><strong>OpenCode</strong><small>opencode.ps1 — Tests GitBash/Vim + más microjuegos MindWare</small></div>
                    <span class="badge-ready">LISTO</span>
                  </div>
                  <div class="agent-row">
                    <div><strong>Orca</strong><small>orca.exe — Workspaces paralelos y monitoreo de RAM (8 GB)</small></div>
                    <span class="badge-ready">LISTO</span>
                  </div>
                  <div class="agent-row">
                    <div><strong>Freebuff</strong><small>App escritorio — Pulido CSS, presets Antistress y audio</small></div>
                    <span class="badge-ready">MANUAL</span>
                  </div>
                  <pre class="code-box">.\\scripts\\dispatch-agents.ps1
.\\scripts\\build-iso.ps1
.\\scripts\\run-vm.ps1</pre>
                </div>
              `;
            });
            break;
        }
      },
      show() {
        document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
        deskScreen.classList.add('active');
        refreshIdentity();
        setWallpaper(localStorage.getItem('chessyos_wallpaper') || 'synthwave');
        trayAudio.textContent = ChessyAudio.isMuted() ? '🔇' : '🔊';
        updateClock();
        if (openWins.size === 0) {
          desktopApi.openWindow('terminal');
        }
      }
    };

    // Wire icons & start menu
    document.querySelectorAll('[data-open]').forEach((btn) => {
      btn.addEventListener('click', () => desktopApi.openWindow(btn.dataset.open));
    });
    startBtn.addEventListener('click', () => {
      const hidden = startMenu.classList.toggle('hidden');
      startBtn.setAttribute('aria-expanded', String(!hidden));
    });
    trayNick.addEventListener('click', () => desktopApi.openWindow('trainer'));
    trayAudio.addEventListener('click', () => {
      trayAudio.textContent = ChessyAudio.toggleMute() ? '🔇' : '🔊';
    });
    replayBtn.addEventListener('click', () => {
      closeStartMenu();
      ChessyBoot.startProfessorLinux({
        replayOnly: true,
        onComplete: () => desktopApi.show()
      });
    });
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('#start-menu') && !e.target.closest('#start-btn')) {
        closeStartMenu();
      }
    });
    setInterval(updateClock, 15000);

    return desktopApi;
  }

  global.createDesktop = createDesktop;
})(window);
