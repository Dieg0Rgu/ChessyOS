/* ChessyOS v1 — ChessyWare (WarioWare + MindWare 8-Microgame Frenzy) */
(function (global) {
  function createChessyWareApp(container) {
    let score = 0;
    let lives = 4;
    let speed = 1;
    let best = Number(localStorage.getItem('chessyos_ware_best') || '0');
    let timerInt = null;
    let playing = false;
    let activeKeyHandler = null;

    container.innerHTML = `
      <div class="ware-root">
        <div class="ware-hud">
          <span>⚡ CHESSYWARE</span>
          <span id="cw-lives">🧀🧀🧀🧀</span>
          <span>PTS: <strong id="cw-score">0</strong> · BEST: <strong id="cw-best">${best}</strong></span>
        </div>
        <div class="ware-timer-bar"><div id="cw-timer" class="ware-timer-fill"></div></div>
        <div id="cw-arena" class="ware-arena"></div>
      </div>
    `;

    const arena = container.querySelector('#cw-arena');
    const scoreEl = container.querySelector('#cw-score');
    const bestEl = container.querySelector('#cw-best');
    const livesEl = container.querySelector('#cw-lives');
    const timerEl = container.querySelector('#cw-timer');

    function updateHud() {
      scoreEl.textContent = score;
      bestEl.textContent = best;
      livesEl.textContent = '🧀'.repeat(Math.max(0, lives)) + '·'.repeat(Math.max(0, 4 - lives));
    }

    function clearTimers() {
      if (timerInt) { clearInterval(timerInt); timerInt = null; }
      if (activeKeyHandler) {
        window.removeEventListener('keydown', activeKeyHandler);
        activeKeyHandler = null;
      }
    }

    function showTitle() {
      clearTimers();
      playing = false;
      timerEl.style.width = '100%';
      arena.innerHTML = `
        <h2 class="ware-command">¡CHESSYWARE!</h2>
        <p style="max-width:380px;color:#e2e8f0;margin:0;font-size:0.9rem;">
          Microjuegos rápidos estilo <strong>WarioWare</strong> + retos mentales <strong>MindWare</strong>. ¡Acelera cada 4 rondas!
        </p>
        <button type="button" class="ware-btn primary" id="cw-start">▶ ¡A JUGAR!</button>
      `;
      arena.querySelector('#cw-start').addEventListener('click', () => {
        ChessyAudio.confirm();
        score = 0; lives = 4; speed = 1; playing = true;
        updateHud();
        nextRound();
      });
    }

    function finishRound(won) {
      if (!playing) return;
      clearTimers();
      if (won) {
        score++;
        if (score > best) {
          best = score;
          localStorage.setItem('chessyos_ware_best', String(best));
        }
        ChessyAudio.win();
        arena.innerHTML = `<h2 class="ware-command" style="color:#4ade80">¡BIEN! +1</h2>`;
      } else {
        lives--;
        ChessyAudio.lose();
        arena.innerHTML = `<h2 class="ware-command" style="color:#fb7185">¡FALLASTE!</h2>`;
      }
      updateHud();

      if (lives <= 0) {
        setTimeout(() => {
          playing = false;
          arena.innerHTML = `
            <h2 class="ware-command" style="color:#fb7185">GAME OVER</h2>
            <p style="font-size:1.1rem;margin:0;">Puntuación: <strong>${score}</strong> · Récord: <strong>${best}</strong></p>
            <button type="button" class="ware-btn primary" id="cw-retry">↻ Reintentar</button>
          `;
          arena.querySelector('#cw-retry').addEventListener('click', () => {
            score = 0; lives = 4; speed = 1; playing = true;
            updateHud();
            nextRound();
          });
        }, 850);
        return;
      }

      const nextDelay = 750;
      if (score > 0 && score % 4 === 0) {
        speed = Math.min(2.2, speed + 0.18);
        arena.innerHTML += `<p style="color:#38bdf8;font-weight:800;margin:0;">⚡ ¡MÁS RÁPIDO! x${speed.toFixed(1)}</p>`;
      }
      setTimeout(nextRound, nextDelay);
    }

    function runTimer(durationMs, onTimeout) {
      const scaled = Math.max(1900, durationMs / speed);
      const start = performance.now();
      let lastTick = 0;
      timerEl.style.width = '100%';
      timerInt = setInterval(() => {
        const elapsed = performance.now() - start;
        const pct = Math.max(0, 1 - elapsed / scaled);
        timerEl.style.width = (pct * 100) + '%';
        if (elapsed - lastTick > (pct < 0.35 ? 180 : 480)) {
          lastTick = elapsed;
          ChessyAudio.tick(pct < 0.35);
        }
        if (elapsed >= scaled) {
          clearTimers();
          onTimeout();
        }
      }, 40);
    }

    const microgames = [
      // 1. Whack-a-Bug
      function (done) {
        let left = 3;
        const bugs = new Set();
        while (bugs.size < 3) bugs.add(Math.floor(Math.random() * 6));
        arena.innerHTML = `<h2 class="ware-command">¡APLASTA BUGS!</h2><div class="ware-grid" style="grid-template-columns:repeat(3,82px)"></div>`;
        const grid = arena.querySelector('.ware-grid');
        for (let i = 0; i < 6; i++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ware-btn';
          btn.style.height = '72px';
          btn.textContent = bugs.has(i) ? '🐛' : '⬜';
          btn.addEventListener('click', () => {
            if (bugs.has(i)) {
              bugs.delete(i);
              btn.textContent = '💥';
              left--;
              ChessyAudio.pop(1.3);
              if (left === 0) done(true);
            }
          });
          grid.appendChild(btn);
        }
        runTimer(4600, () => done(false));
      },
      // 2. Quick Mental Math (MindWare)
      function (done) {
        const a = 3 + Math.floor(Math.random() * 9);
        const b = 2 + Math.floor(Math.random() * 9);
        const ans = a + b;
        const opts = new Set([ans]);
        while (opts.size < 4) opts.add(ans + Math.floor(Math.random() * 9) - 4);
        const arr = [...opts].sort(() => Math.random() - 0.5);
        arena.innerHTML = `<h2 class="ware-command">¡SUMA! ${a} + ${b}</h2><div class="ware-grid" style="grid-template-columns:repeat(2,110px)"></div>`;
        const grid = arena.querySelector('.ware-grid');
        arr.forEach((v) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ware-btn';
          btn.textContent = v;
          btn.addEventListener('click', () => done(v === ans));
          grid.appendChild(btn);
        });
        runTimer(4400, () => done(false));
      },
      // 3. Reverse Arrow (MindWare brain flip!)
      function (done) {
        const dirs = [
          { show: '⬆️', opp: '⬇️' },
          { show: '⬇️', opp: '⬆️' },
          { show: '⬅️', opp: '➡️' },
          { show: '➡️', opp: '⬅️' }
        ];
        const pick = dirs[Math.floor(Math.random() * dirs.length)];
        arena.innerHTML = `
          <h2 class="ware-command">¡LO OPUESTO!</h2>
          <div style="font-size:3rem">${pick.show}</div>
          <div class="ware-grid" style="grid-template-columns:repeat(4,68px)"></div>
        `;
        const grid = arena.querySelector('.ware-grid');
        ['⬆️', '⬇️', '⬅️', '➡️'].forEach((arrow) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ware-btn';
          btn.textContent = arrow;
          btn.addEventListener('click', () => done(arrow === pick.opp));
          grid.appendChild(btn);
        });
        runTimer(4400, () => done(false));
      },
      // 4. Odd One Out
      function (done) {
        const odd = Math.floor(Math.random() * 9);
        arena.innerHTML = `<h2 class="ware-command">¡EL DISTINTO!</h2><div class="ware-grid" style="grid-template-columns:repeat(3,72px)"></div>`;
        const grid = arena.querySelector('.ware-grid');
        for (let i = 0; i < 9; i++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ware-btn';
          btn.textContent = i === odd ? '🧀' : '🐧';
          btn.addEventListener('click', () => done(i === odd));
          grid.appendChild(btn);
        }
        runTimer(4200, () => done(false));
      },
      // 5. Mash Compile!
      function (done) {
        let hits = 0;
        const need = 6;
        arena.innerHTML = `
          <h2 class="ware-command">¡COMPILA! (${need})</h2>
          <button type="button" class="ware-btn primary" id="cw-mash">⚙ MAKE! (0/${need})</button>
          <small style="color:#94a3b8">Clic rápido o barra Espaciadora</small>
        `;
        const btn = arena.querySelector('#cw-mash');
        const hit = () => {
          hits++;
          ChessyAudio.clack();
          btn.textContent = `⚙ MAKE! (${hits}/${need})`;
          if (hits >= need) done(true);
        };
        btn.addEventListener('click', hit);
        activeKeyHandler = (e) => { if (e.code === 'Space') { e.preventDefault(); hit(); } };
        window.addEventListener('keydown', activeKeyHandler);
        runTimer(4400, () => done(false));
      },
      // 6. Stroop Color Trick (MindWare)
      function (done) {
        const palette = [
          { word: 'ROJO', color: '#ef4444' },
          { word: 'AZUL', color: '#38bdf8' },
          { word: 'VERDE', color: '#4ade80' },
          { word: 'ORO', color: '#facc15' }
        ];
        const wordPick = palette[Math.floor(Math.random() * palette.length)];
        let colorPick = palette[Math.floor(Math.random() * palette.length)];
        if (colorPick.word === wordPick.word) colorPick = palette[(palette.indexOf(colorPick) + 1) % palette.length];
        arena.innerHTML = `
          <h2 class="ware-command">¡COLOR REAL!</h2>
          <div style="font-size:2.4rem;font-weight:900;color:${colorPick.color}">${wordPick.word}</div>
          <div class="ware-grid" style="grid-template-columns:repeat(2,115px)"></div>
        `;
        const grid = arena.querySelector('.ware-grid');
        palette.forEach((p) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ware-btn';
          btn.textContent = p.word;
          btn.addEventListener('click', () => done(p.word === colorPick.word));
          grid.appendChild(btn);
        });
        runTimer(4500, () => done(false));
      },
      // 7. Catch the Cheese Chip!
      function (done) {
        arena.innerHTML = `
          <h2 class="ware-command">¡ATRAPA EL QUESO!</h2>
          <div id="cw-catch-box" style="position:relative;width:300px;height:140px;background:rgba(255,255,255,0.06);border-radius:12px;border:1px solid #38bdf8;overflow:hidden;"></div>
        `;
        const box = arena.querySelector('#cw-catch-box');
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.textContent = '🧀';
        chip.style.cssText = 'position:absolute;font-size:2.2rem;background:none;border:none;cursor:pointer;left:120px;top:40px;transition:left 0.32s,top 0.32s;';
        box.appendChild(chip);
        const hop = setInterval(() => {
          chip.style.left = Math.floor(Math.random() * 235) + 'px';
          chip.style.top = Math.floor(Math.random() * 82) + 'px';
        }, Math.max(360, 620 / speed));
        chip.addEventListener('click', () => { clearInterval(hop); done(true); });
        runTimer(4200, () => { clearInterval(hop); done(false); });
      },
      // 8. Memory Sequence (MindWare)
      function (done) {
        const seq = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, 3);
        let step = 0;
        let ready = false;
        arena.innerHTML = `<h2 class="ware-command">¡MEMORIZA!</h2><div class="ware-grid" style="grid-template-columns:repeat(4,68px)"></div>`;
        const grid = arena.querySelector('.ware-grid');
        const btns = [0, 1, 2, 3].map((i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ware-btn';
          b.style.height = '68px';
          b.textContent = i + 1;
          b.addEventListener('click', () => {
            if (!ready) return;
            ChessyAudio.click(true);
            if (i === seq[step]) {
              b.style.background = '#22c55e';
              step++;
              if (step === seq.length) done(true);
            } else {
              done(false);
            }
          });
          grid.appendChild(b);
          return b;
        });

        seq.forEach((idx, pos) => {
          setTimeout(() => {
            btns[idx].style.background = '#facc15';
            btns[idx].style.color = '#000';
            ChessyAudio.blip(500 + pos * 120);
            setTimeout(() => {
              btns[idx].style.background = '';
              btns[idx].style.color = '';
              if (pos === seq.length - 1) {
                ready = true;
                const h = arena.querySelector('.ware-command');
                if (h) h.textContent = '¡REPÍTELO!';
              }
            }, 340);
          }, 260 + pos * 460);
        });
        runTimer(6200, () => done(false));
      }
    ];

    function nextRound() {
      if (!playing) return;
      const pick = microgames[Math.floor(Math.random() * microgames.length)];
      pick(finishRound);
    }

    showTitle();
    return clearTimers;
  }

  global.createChessyWareApp = createChessyWareApp;
})(window);
