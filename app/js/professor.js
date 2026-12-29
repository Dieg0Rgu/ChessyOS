/* ChessyOS v1 — Boot Splash + Pokémon-style Professor Linux Intro + Immutable Nickname Lock */
(function (global) {
  const LOCK_KEY = 'chessyos_nickname_locked';

  function runBootSplash(onDone) {
    const progress = document.getElementById('boot-progress');
    const bar = progress.parentElement;
    const log = document.getElementById('boot-log');
    const lines = [
      '[    0.000] Linux version 6.12-chessyos (kernel.org LTS)',
      '[    0.214] ACPI: Acer / QEMU platform ready',
      '[    0.492] simpledrm: blue-cheese-chip logo initialized',
      '[    0.788] VFS: Mounted initramfs (BusyBox + ChessyOS)',
      '[    1.120] Loading AI wallpapers & audio synth...',
      '[    1.480] Spawning Professor Linux onboarding...'
    ];
    let i = 0;
    const t = setInterval(() => {
      if (i < lines.length) {
        log.textContent += lines[i] + '\n';
        const pct = Math.round(((i + 1) / lines.length) * 100);
        progress.style.width = pct + '%';
        bar.setAttribute('aria-valuenow', String(pct));
        i++;
      } else {
        clearInterval(t);
        setTimeout(onDone, 360);
      }
    }, 260);
  }

  function startProfessorLinux(options) {
    const replayOnly = Boolean(options && options.replayOnly);
    const onComplete = options.onComplete;

    const screen = document.getElementById('professor-screen');
    const textEl = document.getElementById('prof-text');
    const box = document.getElementById('prof-dialogue-box');
    const nextBtn = document.getElementById('prof-next-btn');
    const hint = document.getElementById('prof-hint');
    const distroStrip = document.getElementById('prof-distro-strip');
    const nickForm = document.getElementById('prof-nick-form');
    const nickInput = document.getElementById('prof-nick-input');
    const confirmRow = document.getElementById('prof-confirm-row');
    const confirmYes = document.getElementById('prof-confirm-yes');
    const confirmNo = document.getElementById('prof-confirm-no');
    const muteBtn = document.getElementById('prof-mute-btn');

    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    screen.classList.add('active');

    muteBtn.textContent = ChessyAudio.isMuted() ? '🔇' : '🔊';
    muteBtn.onclick = (e) => {
      e.stopPropagation();
      muteBtn.textContent = ChessyAudio.toggleMute() ? '🔇' : '🔊';
    };

    const existingNick = localStorage.getItem(LOCK_KEY);
    const steps = [
      {
        text: '¡Hola! ¡Encantado de conocerte! ¡Bienvenido al apasionante mundo de Linux!',
        distros: false
      },
      {
        text: 'Mi nombre es Professor Linux. La gente suele llamarme el Guía de los Kernels y las Distros.',
        distros: false
      },
      {
        text: 'Este mundo está habitado por increíbles distribuciones: Debian (la roca estable), Arch (tú lo armas todo), Fedora, Ubuntu, NixOS y la diminuta Alpine.',
        distros: true
      },
      {
        text: '¡Y hoy nace una nueva especie! ChessyOS: impulsado por el chip de queso azul, con terminal GitBash, Vim, juegos Antistress y locura ChessyWare.',
        distros: true
      }
    ];

    if (!replayOnly && !existingNick) {
      steps.push({
        text: 'Primero dime... ¿cuál es tu nickname de entrenador Linux? ¡CUIDADO! Una vez fijado, NO podrás cambiarlo nunca en ChessyOS.',
        distros: false,
        askNick: true
      });
    } else {
      steps.push({
        text: `¡Tu licencia ya está grabada para ${existingNick || 'trainer'}! Recuerda: tu nickname es permanente. ¡A disfrutar ChessyOS!`,
        distros: true,
        finishNow: true
      });
    }

    let idx = 0;
    let typingTimer = null;
    let isTyping = false;
    let pendingNick = '';

    function typeText(str) {
      clearInterval(typingTimer);
      isTyping = true;
      textEl.textContent = '';
      let pos = 0;
      typingTimer = setInterval(() => {
        if (pos < str.length) {
          textEl.textContent += str[pos];
          if (pos % 3 === 0) ChessyAudio.blip(580);
          pos++;
        } else {
          clearInterval(typingTimer);
          isTyping = false;
        }
      }, 22);
    }

    function showStep(n) {
      const s = steps[n];
      distroStrip.classList.toggle('hidden', !s.distros);
      nickForm.classList.toggle('hidden', !s.askNick);
      confirmRow.classList.add('hidden');
      nextBtn.classList.toggle('hidden', Boolean(s.askNick));
      hint.textContent = s.askNick ? 'Escribe tu nickname y pulsa Fijar' : 'Clic o Enter para continuar';
      typeText(s.text);
      if (s.askNick) setTimeout(() => nickInput.focus(), 120);
    }

    function advance() {
      const s = steps[idx];
      if (isTyping) {
        clearInterval(typingTimer);
        textEl.textContent = s.text;
        isTyping = false;
        return;
      }
      if (s.askNick || !confirmRow.classList.contains('hidden')) return;
      ChessyAudio.click(true);
      if (idx < steps.length - 1) {
        idx++;
        showStep(idx);
      } else {
        cleanup();
        onComplete(localStorage.getItem(LOCK_KEY) || 'trainer');
      }
    }

    nickForm.onsubmit = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const val = nickInput.value.trim().replace(/[^a-zA-Z0-9_-]/g, '');
      if (val.length < 2) {
        typeText('Usa al menos 2 letras o números para tu nickname (sin espacios).');
        return;
      }
      pendingNick = val;
      nickForm.classList.add('hidden');
      confirmRow.classList.remove('hidden');
      hint.textContent = 'Decisión permanente 🔒';
      ChessyAudio.confirm();
      typeText(`¿Seguro que quieres ser "${pendingNick}" para SIEMPRE? No habrá botón para cambiarlo.`);
    };

    confirmNo.onclick = (e) => {
      e.stopPropagation();
      confirmRow.classList.add('hidden');
      nickForm.classList.remove('hidden');
      hint.textContent = 'Escribe tu nickname y pulsa Fijar';
      nickInput.focus();
    };

    confirmYes.onclick = (e) => {
      e.stopPropagation();
      localStorage.setItem(LOCK_KEY, pendingNick);
      ChessyVFS.syncNickname(pendingNick);
      confirmRow.classList.add('hidden');
      nextBtn.classList.remove('hidden');
      ChessyAudio.lock();
      steps[idx] = {
        text: `¡Excelente, ${pendingNick}! Tu nickname quedó sellado en /etc/chessyos-nickname. ¡Tu propia aventura ChessyOS está a punto de comenzar!`,
        distros: true
      };
      showStep(idx);
    };

    function keyHandler(e) {
      if (e.target === nickInput) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        advance();
      }
    }

    function cleanup() {
      clearInterval(typingTimer);
      box.onclick = null;
      nextBtn.onclick = null;
      window.removeEventListener('keydown', keyHandler);
    }

    box.onclick = (e) => {
      if (e.target.closest('button') || e.target.closest('form')) return;
      advance();
    };
    nextBtn.onclick = (e) => {
      e.stopPropagation();
      advance();
    };
    window.addEventListener('keydown', keyHandler);

    showStep(0);
  }

  global.ChessyBoot = {
    LOCK_KEY,
    runBootSplash,
    startProfessorLinux
  };
})(window);
