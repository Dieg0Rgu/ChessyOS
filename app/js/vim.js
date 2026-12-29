/* ChessyOS v1 — Modal Vim Editor (Normal, Insert, Visual, Command) synced with ChessyVFS */
(function (global) {
  function createVimApp(container, filePath) {
    let targetPath = filePath || '/home/trainer/notas.txt';
    let initial = ChessyVFS.read(targetPath);
    let isNew = false;
    if (initial === null) {
      initial = '';
      isNew = true;
    }

    let lines = initial.replace(/\r/g, '').split('\n');
    if (lines.length === 0) lines = [''];
    if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();

    let row = 0;
    let col = 0;
    let mode = 'normal'; // normal | insert | visual | command
    let showNumbers = true;
    let modified = false;
    let statusMsg = isNew ? `"${targetPath}" [New File]` : `"${targetPath}" ${lines.length}L`;
    let cmdBuffer = '';
    let pendingKey = '';
    let yankBuffer = '';
    let undoStack = [];
    let visualStart = null;

    function pushUndo() {
      undoStack.push({ lines: lines.slice(), row, col });
      if (undoStack.length > 40) undoStack.shift();
    }

    function clampCursor() {
      if (row < 0) row = 0;
      if (row >= lines.length) row = lines.length - 1;
      const maxCol = mode === 'insert' ? lines[row].length : Math.max(0, lines[row].length - 1);
      if (col < 0) col = 0;
      if (col > maxCol) col = maxCol;
    }

    container.innerHTML = `
      <div class="vim-root" tabindex="0">
        <div class="vim-buffer"></div>
        <div class="vim-status">
          <div>
            <span class="vim-mode-badge">NORMAL</span>
            <span class="vim-file-label"></span>
          </div>
          <span class="vim-pos-label"></span>
        </div>
        <div class="vim-cmdline"></div>
      </div>
    `;

    const root = container.querySelector('.vim-root');
    const bufEl = container.querySelector('.vim-buffer');
    const modeBadge = container.querySelector('.vim-mode-badge');
    const fileLabel = container.querySelector('.vim-file-label');
    const posLabel = container.querySelector('.vim-pos-label');
    const cmdLine = container.querySelector('.vim-cmdline');

    function escapeHtml(s) {
      return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function render() {
      clampCursor();
      const totalRows = Math.max(lines.length, 16);
      const html = [];
      for (let i = 0; i < totalRows; i++) {
        if (i < lines.length) {
          const text = lines[i];
          const isCur = i === row;
          const ln = showNumbers ? `<span class="vim-ln">${i + 1}</span>` : '';
          let contentHtml = '';
          if (isCur) {
            const safeCol = Math.min(col, text.length);
            const before = escapeHtml(text.slice(0, safeCol));
            const curChar = safeCol < text.length ? escapeHtml(text[safeCol]) : ' ';
            const after = escapeHtml(text.slice(safeCol + 1));
            const cls = mode === 'insert' ? 'vim-cursor insert' : 'vim-cursor';
            contentHtml = `${before}<span class="${cls}">${curChar}</span>${after}`;
          } else {
            contentHtml = escapeHtml(text || ' ');
          }
          html.push(`<div class="vim-line${isCur ? ' current' : ''}">${ln}<span class="vim-text">${contentHtml}</span></div>`);
        } else {
          const ln = showNumbers ? '<span class="vim-ln"></span>' : '';
          html.push(`<div class="vim-line tilde">${ln}<span class="vim-text">~</span></div>`);
        }
      }
      bufEl.innerHTML = html.join('');
      modeBadge.textContent = mode.toUpperCase();
      modeBadge.className = 'vim-mode-badge ' + mode;
      fileLabel.textContent = ` ${targetPath}${modified ? ' [+]' : ''}`;
      posLabel.textContent = `${row + 1},${col + 1}  ${Math.round(((row + 1) / Math.max(1, lines.length)) * 100)}%`;

      if (mode === 'command') {
        cmdLine.textContent = ':' + cmdBuffer + '▌';
      } else {
        cmdLine.textContent = statusMsg;
      }
    }

    function saveFile() {
      const content = lines.join('\n') + '\n';
      const res = ChessyVFS.write(targetPath, content);
      if (res.ok) {
        modified = false;
        statusMsg = `"${targetPath}" ${lines.length}L, ${content.length}B written`;
        ChessyAudio.confirm();
        return true;
      } else {
        statusMsg = `E212: ${res.error}`;
        ChessyAudio.lose();
        return false;
      }
    }

    function runCommand(raw) {
      const cmd = raw.trim();
      if (cmd === 'w') {
        saveFile();
      } else if (cmd.startsWith('w ')) {
        targetPath = ChessyVFS.normalize(ChessyVFS.HOME, cmd.slice(2).trim());
        saveFile();
      } else if (cmd === 'q') {
        if (modified) {
          statusMsg = 'E37: No write since last change (add ! to override)';
        } else {
          statusMsg = 'Usa el botón × de la ventana para cerrar Vim o :e <archivo>';
        }
      } else if (cmd === 'q!') {
        modified = false;
        const orig = ChessyVFS.read(targetPath);
        lines = orig ? orig.replace(/\r/g, '').split('\n') : [''];
        if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
        statusMsg = `Cambios descartados en "${targetPath}"`;
      } else if (cmd === 'wq' || cmd === 'x') {
        if (saveFile()) {
          statusMsg += ' (guardado en VFS)';
        }
      } else if (cmd === 'set number' || cmd === 'set nu') {
        showNumbers = true;
        statusMsg = 'line numbers ON';
      } else if (cmd === 'set nonumber' || cmd === 'set nonu') {
        showNumbers = false;
        statusMsg = 'line numbers OFF';
      } else if (cmd.startsWith('e ')) {
        const np = ChessyVFS.normalize(ChessyVFS.HOME, cmd.slice(2).trim());
        targetPath = np;
        const txt = ChessyVFS.read(np);
        lines = txt !== null ? txt.replace(/\r/g, '').split('\n') : [''];
        if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
        row = 0; col = 0; modified = false;
        statusMsg = txt !== null ? `"${np}" ${lines.length}L` : `"${np}" [New File]`;
      } else if (cmd === 'help') {
        statusMsg = 'i:Insert  Esc:Normal  h/j/k/l  dd:Borrar  yy:Copiar  p:Pegar  u:Undo  :w :wq :set nu';
      } else if (cmd === '') {
        statusMsg = '';
      } else {
        statusMsg = `E492: Not an editor command: ${cmd}`;
      }
      mode = 'normal';
      cmdBuffer = '';
    }

    root.addEventListener('keydown', (e) => {
      e.stopPropagation();

      if (mode === 'command') {
        if (e.key === 'Escape') {
          mode = 'normal'; cmdBuffer = ''; statusMsg = '';
        } else if (e.key === 'Enter') {
          runCommand(cmdBuffer);
        } else if (e.key === 'Backspace') {
          cmdBuffer = cmdBuffer.slice(0, -1);
          if (cmdBuffer.length === 0 && e.ctrlKey) { mode = 'normal'; }
        } else if (e.key.length === 1) {
          cmdBuffer += e.key;
        }
        e.preventDefault();
        render();
        return;
      }

      if (mode === 'insert') {
        if (e.key === 'Escape') {
          mode = 'normal';
          col = Math.max(0, col - 1);
          statusMsg = '';
        } else if (e.key === 'Enter') {
          pushUndo();
          const cur = lines[row];
          lines[row] = cur.slice(0, col);
          lines.splice(row + 1, 0, cur.slice(col));
          row++; col = 0; modified = true;
          ChessyAudio.clack();
        } else if (e.key === 'Backspace') {
          pushUndo();
          if (col > 0) {
            const cur = lines[row];
            lines[row] = cur.slice(0, col - 1) + cur.slice(col);
            col--; modified = true;
          } else if (row > 0) {
            const prevLen = lines[row - 1].length;
            lines[row - 1] += lines[row];
            lines.splice(row, 1);
            row--; col = prevLen; modified = true;
          }
          ChessyAudio.clack();
        } else if (e.key === 'Tab') {
          pushUndo();
          const cur = lines[row];
          lines[row] = cur.slice(0, col) + '  ' + cur.slice(col);
          col += 2; modified = true;
        } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          pushUndo();
          const cur = lines[row];
          lines[row] = cur.slice(0, col) + e.key + cur.slice(col);
          col++; modified = true;
          ChessyAudio.clack();
        }
        e.preventDefault();
        render();
        return;
      }

      // NORMAL / VISUAL mode
      const k = e.key;
      if (pendingKey === 'd' && k === 'd') {
        pushUndo();
        yankBuffer = lines[row];
        if (lines.length > 1) lines.splice(row, 1);
        else lines[0] = '';
        if (row >= lines.length) row = lines.length - 1;
        col = 0; modified = true; pendingKey = '';
        statusMsg = '1 line deleted';
      } else if (pendingKey === 'y' && k === 'y') {
        yankBuffer = lines[row];
        pendingKey = '';
        statusMsg = '1 line yanked';
      } else if (pendingKey === 'g' && k === 'g') {
        row = 0; col = 0; pendingKey = '';
      } else {
        pendingKey = '';
        if (k === 'h' || k === 'ArrowLeft') col--;
        else if (k === 'l' || k === 'ArrowRight') col++;
        else if (k === 'j' || k === 'ArrowDown') row++;
        else if (k === 'k' || k === 'ArrowUp') row--;
        else if (k === '0') col = 0;
        else if (k === '$') col = Math.max(0, lines[row].length - 1);
        else if (k === 'w') {
          const rest = lines[row].slice(col);
          const m = rest.match(/^\S*\s+/);
          if (m) col += m[0].length;
          else if (row < lines.length - 1) { row++; col = 0; }
        } else if (k === 'b') {
          const before = lines[row].slice(0, col);
          const m = before.match(/\S+\s*$/);
          if (m) col -= m[0].length;
          else if (row > 0) { row--; col = Math.max(0, lines[row].length - 1); }
        } else if (k === 'G') { row = lines.length - 1; col = 0; }
        else if (k === 'g') { pendingKey = 'g'; }
        else if (k === 'd') { pendingKey = 'd'; }
        else if (k === 'y') { pendingKey = 'y'; }
        else if (k === 'x') {
          if (lines[row].length > 0) {
            pushUndo();
            const cur = lines[row];
            lines[row] = cur.slice(0, col) + cur.slice(col + 1);
            modified = true;
          }
        } else if (k === 'p') {
          if (yankBuffer !== '') {
            pushUndo();
            lines.splice(row + 1, 0, yankBuffer);
            row++; col = 0; modified = true;
          }
        } else if (k === 'u') {
          if (undoStack.length) {
            const prev = undoStack.pop();
            lines = prev.lines; row = prev.row; col = prev.col;
            statusMsg = 'undo';
          }
        } else if (k === 'i') { mode = 'insert'; statusMsg = '-- INSERT --'; }
        else if (k === 'a') { mode = 'insert'; col = Math.min(lines[row].length, col + 1); statusMsg = '-- INSERT --'; }
        else if (k === 'o') { pushUndo(); mode = 'insert'; lines.splice(row + 1, 0, ''); row++; col = 0; modified = true; statusMsg = '-- INSERT --'; }
        else if (k === 'O') { pushUndo(); mode = 'insert'; lines.splice(row, 0, ''); col = 0; modified = true; statusMsg = '-- INSERT --'; }
        else if (k === 'v') { mode = 'visual'; visualStart = { row, col }; statusMsg = '-- VISUAL --'; }
        else if (k === ':') { mode = 'command'; cmdBuffer = ''; }
        else if (k === 'Escape') { mode = 'normal'; visualStart = null; statusMsg = ''; }
      }
      e.preventDefault();
      render();
    });

    root.addEventListener('click', () => root.focus());
    render();
    setTimeout(() => root.focus(), 40);
  }

  global.createVimApp = createVimApp;
})(window);
