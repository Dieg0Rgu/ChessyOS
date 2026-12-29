/* ChessyOS v1 — CheeseStress (Antistress-inspired tactile toybox) */
(function (global) {
  function createAntistressApp(container) {
    let activeTab = 'bubbles';
    let poppedCount = 0;
    let rainOn = false;
    let animId = null;
    let tabCleanup = null;

    container.innerHTML = `
      <div class="stress-root">
        <div class="app-tabs">
          <button type="button" class="tab-btn active" data-tab="bubbles">🫧 Burbujas</button>
          <button type="button" class="tab-btn" data-tab="cradle">⚙️ Newton</button>
          <button type="button" class="tab-btn" data-tab="sand">🏖 Zen</button>
          <button type="button" class="tab-btn" data-tab="fidget">🎛 Fidget</button>
          <button type="button" class="tab-btn" data-tab="chimes">🎐 Lluvia</button>
        </div>
        <div class="stress-stage"></div>
      </div>
    `;

    const tabs = container.querySelectorAll('.tab-btn');
    const stage = container.querySelector('.stress-stage');

    function cleanup() {
      if (animId) { cancelAnimationFrame(animId); animId = null; }
      if (tabCleanup) { tabCleanup(); tabCleanup = null; }
    }

    function renderBubbles() {
      cleanup();
      stage.innerHTML = `
        <div class="bubble-grid"></div>
        <div class="stress-subbar">
          <span>Reventadas: <strong id="pop-count">${poppedCount}</strong></span>
          <button type="button" class="action-pill" id="refill-bubbles">Recargar plástico</button>
        </div>
      `;
      const grid = stage.querySelector('.bubble-grid');
      const countEl = stage.querySelector('#pop-count');
      for (let i = 0; i < 40; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bubble';
        b.setAttribute('aria-label', 'Burbuja');
        b.addEventListener('pointerdown', () => {
          if (b.classList.contains('popped')) return;
          b.classList.add('popped');
          poppedCount++;
          countEl.textContent = poppedCount;
          ChessyAudio.pop(0.85 + Math.random() * 0.4);
        });
        grid.appendChild(b);
      }
      stage.querySelector('#refill-bubbles').addEventListener('click', () => {
        grid.querySelectorAll('.bubble').forEach((b) => b.classList.remove('popped'));
        ChessyAudio.confirm();
      });
    }

    function renderCradle() {
      cleanup();
      stage.innerHTML = `
        <canvas class="cradle-canvas" width="440" height="250"></canvas>
        <div class="stress-subbar">
          <span>Toca o arrastra una bola metálica para soltarla</span>
          <button type="button" class="action-pill" id="cradle-kick">Impulso</button>
        </div>
      `;
      const canvas = stage.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      const count = 5;
      const r = 21;
      const len = 148;
      const anchorY = 44;
      const startX = canvas.width / 2 - ((count - 1) * r * 2) / 2;

      const balls = Array.from({ length: count }, (_, i) => ({
        ax: startX + i * r * 2,
        angle: i === 0 ? -0.68 : 0,
        vel: 0
      }));
      let dragging = -1;

      function posOf(b) {
        return { x: b.ax + Math.sin(b.angle) * len, y: anchorY + Math.cos(b.angle) * len };
      }

      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
        const my = (e.clientY - rect.top) * (canvas.height / rect.height);
        for (let i = 0; i < count; i++) {
          const p = posOf(balls[i]);
          if (Math.hypot(mx - p.x, my - p.y) < r + 10) {
            dragging = i;
            break;
          }
        }
      });
      canvas.addEventListener('pointermove', (e) => {
        if (dragging < 0) return;
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
        const my = (e.clientY - rect.top) * (canvas.height / rect.height);
        const b = balls[dragging];
        b.angle = Math.max(-1.1, Math.min(1.1, Math.atan2(mx - b.ax, Math.max(20, my - anchorY))));
        b.vel = 0;
      });
      const onUp = () => { dragging = -1; };
      window.addEventListener('pointerup', onUp);
      tabCleanup = () => window.removeEventListener('pointerup', onUp);

      stage.querySelector('#cradle-kick').addEventListener('click', () => {
        balls[0].angle = -0.82;
        balls[0].vel = 0;
      });

      function step() {
        const g = 0.0085;
        for (let i = 0; i < count; i++) {
          if (i === dragging) continue;
          const b = balls[i];
          const acc = -g * Math.sin(b.angle);
          b.vel = (b.vel + acc) * 0.9985;
          b.angle += b.vel;
        }
        // Simple elastic momentum transfer between adjacent balls
        for (let i = 0; i < count - 1; i++) {
          const a = balls[i];
          const b = balls[i + 1];
          const pa = posOf(a);
          const pb = posOf(b);
          if (pa.x + r >= pb.x - r && a.vel - b.vel > 0) {
            const tmp = a.vel;
            a.vel = b.vel;
            b.vel = tmp;
            if (Math.abs(tmp - a.vel) > 0.015) ChessyAudio.click(true);
            const mid = (a.angle + b.angle) / 2;
            if (a.angle > b.angle) { a.angle = mid; b.angle = mid; }
          }
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Frame bar
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(startX - 42, anchorY);
        ctx.lineTo(startX + (count - 1) * r * 2 + 42, anchorY);
        ctx.stroke();

        for (const b of balls) {
          const p = posOf(b);
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(b.ax, anchorY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          const grad = ctx.createRadialGradient(p.x - 6, p.y - 7, 2, p.x, p.y, r);
          grad.addColorStop(0, '#f8fafc');
          grad.addColorStop(0.55, '#38bdf8');
          grad.addColorStop(1, '#0f172a');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        animId = requestAnimationFrame(step);
      }
      step();
    }

    function renderSand() {
      cleanup();
      stage.innerHTML = `
        <canvas class="zen-canvas" width="440" height="240"></canvas>
        <div class="stress-subbar">
          <span>Arrastra para rastrillar tu jardín Zen</span>
          <button type="button" class="action-pill" id="sand-reset">Alisar arena</button>
        </div>
      `;
      const canvas = stage.querySelector('canvas');
      const ctx = canvas.getContext('2d');

      function drawBase() {
        ctx.fillStyle = '#e7d7b1';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = 'rgba(139, 115, 85, 0.16)';
        ctx.lineWidth = 2;
        for (let y = 12; y < canvas.height; y += 12) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(canvas.width, y);
          ctx.stroke();
        }
        // Decorative blue-cheese stones
        [[95, 110, 22], [335, 155, 18], [310, 82, 12]].forEach(([x, y, rad]) => {
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.ellipse(x, y, rad, rad * 0.72, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });
      }
      drawBase();

      let drawing = false;
      let last = null;
      canvas.addEventListener('pointerdown', (e) => {
        drawing = true;
        const r = canvas.getBoundingClientRect();
        last = { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drawing || !last) return;
        const r = canvas.getBoundingClientRect();
        const nx = (e.clientX - r.left) * (canvas.width / r.width);
        const ny = (e.clientY - r.top) * (canvas.height / r.height);
        [-10, 0, 10].forEach((off) => {
          ctx.strokeStyle = 'rgba(120, 95, 62, 0.45)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(last.x, last.y + off);
          ctx.lineTo(nx, ny + off);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 250, 232, 0.65)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(last.x, last.y + off + 3);
          ctx.lineTo(nx, ny + off + 3);
          ctx.stroke();
        });
        last = { x: nx, y: ny };
      });
      const onUp = () => { drawing = false; last = null; };
      window.addEventListener('pointerup', onUp);
      tabCleanup = () => window.removeEventListener('pointerup', onUp);
      stage.querySelector('#sand-reset').addEventListener('click', () => {
        drawBase();
        ChessyAudio.chime(2);
      });
    }

    function renderFidget() {
      cleanup();
      const items = [
        { label: 'Switch', icon: '🎚' },
        { label: 'Keycap', icon: '⌨️' },
        { label: 'Click', icon: '🔘' },
        { label: 'Queso', icon: '🧀' },
        { label: 'Campana', icon: '🔔' },
        { label: 'Spin', icon: '💠' }
      ];
      stage.innerHTML = `<div class="fidget-board"></div>`;
      const board = stage.querySelector('.fidget-board');
      items.forEach((it, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fidget-tile';
        btn.innerHTML = `<div><div style="font-size:2rem;margin-bottom:6px">${it.icon}</div>${it.label}</div>`;
        btn.addEventListener('click', () => {
          btn.classList.toggle('on');
          if (idx === 1) ChessyAudio.clack();
          else if (idx === 4) ChessyAudio.chime(idx);
          else if (idx === 3) ChessyAudio.pop(1.2);
          else ChessyAudio.click(btn.classList.contains('on'));
        });
        board.appendChild(btn);
      });
    }

    function renderChimes() {
      cleanup();
      stage.innerHTML = `
        <button type="button" class="action-pill" id="rain-toggle">${rainOn ? '⏸ Pausar lluvia' : '🌧 Activar lluvia suave'}</button>
        <div class="chime-row"></div>
        <div class="stress-subbar">Toca las barras de cristal para tocar notas pentatónicas</div>
      `;
      const toggle = stage.querySelector('#rain-toggle');
      toggle.addEventListener('click', () => {
        rainOn = !rainOn;
        ChessyAudio.setRain(rainOn);
        toggle.textContent = rainOn ? '⏸ Pausar lluvia' : '🌧 Activar lluvia suave';
      });
      const row = stage.querySelector('.chime-row');
      [150, 136, 122, 108, 94, 82, 70].forEach((h, i) => {
        const bar = document.createElement('button');
        bar.type = 'button';
        bar.className = 'chime-bar';
        bar.style.height = h + 'px';
        bar.setAttribute('aria-label', 'Campana ' + (i + 1));
        bar.addEventListener('click', () => ChessyAudio.chime(i));
        row.appendChild(bar);
      });
    }

    function switchTab(name) {
      activeTab = name;
      tabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
      if (name === 'bubbles') renderBubbles();
      else if (name === 'cradle') renderCradle();
      else if (name === 'sand') renderSand();
      else if (name === 'fidget') renderFidget();
      else if (name === 'chimes') renderChimes();
    }

    tabs.forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.tab)));
    switchTab(activeTab);

    return () => {
      cleanup();
      if (rainOn) { rainOn = false; ChessyAudio.setRain(false); }
    };
  }

  global.createAntistressApp = createAntistressApp;
})(window);
