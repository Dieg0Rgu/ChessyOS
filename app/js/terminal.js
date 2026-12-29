/* ChessyOS v1 — GitBash-style Terminal (bash + virtual FS + git + neofetch + vim launch) */
(function (global) {
  function createTerminalApp(container, desktopApi) {
    let cwd = '/home/trainer/ChessyOS';
    const history = [];
    let histIdx = 0;

    function getNick() {
      return localStorage.getItem('chessyos_nickname_locked') || 'trainer';
    }

    function shortPath(p) {
      if (p === '/home/trainer') return '~';
      if (p.startsWith('/home/trainer/')) return '~/' + p.slice('/home/trainer/'.length);
      return p;
    }

    function escapeHtml(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function branchTag() {
      const repoInfo = ChessyVFS.getGitRepo(cwd);
      return repoInfo ? ` <span class="g-branch">(${repoInfo.repo.branch})</span>` : '';
    }

    function promptHtml() {
      return `<span class="g-user">${escapeHtml(getNick())}@chessyos</span> <span class="g-env">MINGW64</span> <span class="g-path">${escapeHtml(shortPath(cwd))}</span>${branchTag()}\n$ `;
    }

    container.innerHTML = `
      <div class="term-root">
        <div class="term-output"></div>
        <div class="term-input-line">
          <span class="term-prompt-live"></span>
          <input type="text" class="term-input" autocomplete="off" spellcheck="false" aria-label="Comando de terminal" />
        </div>
      </div>
    `;

    const root = container.querySelector('.term-root');
    const out = container.querySelector('.term-output');
    const promptLive = container.querySelector('.term-prompt-live');
    const input = container.querySelector('.term-input');

    function writeHtml(html) {
      out.innerHTML += html + '\n';
      root.scrollTop = root.scrollHeight;
    }

    function refreshPrompt() {
      const repoInfo = ChessyVFS.getGitRepo(cwd);
      const br = repoInfo ? ` (${repoInfo.repo.branch})` : '';
      promptLive.innerHTML = `<span class="g-user">${escapeHtml(getNick())}@chessyos</span> <span class="g-path">${escapeHtml(shortPath(cwd))}</span><span class="g-branch">${escapeHtml(br)}</span> $`;
    }

    function neofetch() {
      const nick = getNick();
      const wall = localStorage.getItem('chessyos_wallpaper') || 'synthwave';
      const logo = [
        '  ┌──────────────────┐',
        '  │ ▒▓▓▒ ▀▀  ▀▀ ▒▓▓▒ │',
        '  │ ▓ ╔══╦══╗ ▒ ▓▓▓▒ │',
        '  │ ░ ║CH║ES║ ░ ▒░░▒ │',
        '  │ ▒ ╚══╩══╝ ▓ ▒▒▓▒ │',
        '  │ ▓▓▒  ▄▄  ▄▄ ▒▓▓▓ │',
        '  └──────────────────┘'
      ];
      const info = [
        `${nick}@chessyos`,
        '----------------------',
        'OS: ChessyOS v1.0 (Blue Cheese)',
        'Kernel: Linux LTS (kernel.org)',
        'Shell: Chessy GitBash 5.2',
        'Editor: Vim Modal v1.0',
        `Trainer: ${nick} (LOCKED 🔒)`,
        `Wallpaper: ${wall} (AI Art)`,
        'Games: CheeseStress, ChessyWare'
      ];
      const total = Math.max(logo.length, info.length);
      const pad = ' '.repeat(22);
      const rows = [];
      for (let i = 0; i < total; i++) {
        rows.push(`<span class="g-branch">${escapeHtml(logo[i] || pad)}</span>   <span class="g-ok">${escapeHtml(info[i] || '')}</span>`);
      }
      return rows.join('\n');
    }

    function runGit(args) {
      const sub = args[0];
      if (!sub) return 'usage: git <init|status|add|commit|log|branch|checkout>';
      if (sub === 'init') {
        return `<span class="g-ok">${escapeHtml(ChessyVFS.initGit(cwd))}</span>`;
      }
      const info = ChessyVFS.getGitRepo(cwd);
      if (!info) return '<span class="g-err">fatal: not a git repository (or any of the parent directories): .git</span>';
      const { path: rPath, repo } = info;
      const files = ChessyVFS.listRepoFiles(rPath);

      if (sub === 'status') {
        const modified = [];
        const untracked = [];
        for (const f of files) {
          const cur = ChessyVFS.read(rPath + '/' + f) || '';
          if (!(f in repo.snapshot)) {
            if (!repo.staged.includes(f)) untracked.push(f);
          } else if (repo.snapshot[f] !== cur && !repo.staged.includes(f)) {
            modified.push(f);
          }
        }
        const lines = [`On branch <span class="g-branch">${repo.branch}</span>`];
        if (repo.staged.length) {
          lines.push('Changes to be committed:');
          repo.staged.forEach((f) => lines.push(`  <span class="g-ok">staged:   ${escapeHtml(f)}</span>`));
        }
        if (modified.length) {
          lines.push('Changes not staged for commit:');
          modified.forEach((f) => lines.push(`  <span class="g-err">modified: ${escapeHtml(f)}</span>`));
        }
        if (untracked.length) {
          lines.push('Untracked files:');
          untracked.forEach((f) => lines.push(`  <span class="g-err">${escapeHtml(f)}</span>`));
        }
        if (!repo.staged.length && !modified.length && !untracked.length) {
          lines.push('<span class="g-ok">nothing to commit, working tree clean</span>');
        }
        return lines.join('\n');
      }
      if (sub === 'add') {
        const target = args[1];
        if (!target) return 'Nothing specified, nothing added.';
        if (target === '.' || target === '-A') {
          repo.staged = [...files];
        } else {
          const rel = target.replace(/^\.\//, '');
          if (!files.includes(rel)) return `<span class="g-err">pathspec '${escapeHtml(rel)}' did not match any files</span>`;
          if (!repo.staged.includes(rel)) repo.staged.push(rel);
        }
        ChessyVFS.saveGit();
        return `<span class="g-ok">staged ${repo.staged.length} file(s)</span>`;
      }
      if (sub === 'commit') {
        const mIdx = args.indexOf('-m');
        const msg = mIdx >= 0 ? args.slice(mIdx + 1).join(' ').replace(/^["']|["']$/g, '') : '';
        if (!msg) return '<span class="g-err">error: use git commit -m "mensaje"</span>';
        if (!repo.staged.length) return 'nothing staged to commit (use "git add .")';
        for (const f of repo.staged) {
          repo.snapshot[f] = ChessyVFS.read(rPath + '/' + f) || '';
        }
        const hash = Math.random().toString(16).slice(2, 9);
        repo.commits.unshift({
          hash,
          msg,
          author: getNick(),
          date: new Date().toISOString().slice(0, 10)
        });
        const count = repo.staged.length;
        repo.staged = [];
        ChessyVFS.saveGit();
        return `<span class="g-ok">[${repo.branch} ${hash}] ${escapeHtml(msg)}</span>\n ${count} file(s) changed`;
      }
      if (sub === 'log') {
        if (!repo.commits.length) return 'No commits yet.';
        return repo.commits.map((c) =>
          `<span class="g-path">commit ${c.hash}</span>\nAuthor: ${escapeHtml(c.author)}\nDate:   ${c.date}\n\n    ${escapeHtml(c.msg)}\n`
        ).join('\n');
      }
      if (sub === 'branch') {
        if (args[1]) {
          if (!repo.branches.includes(args[1])) repo.branches.push(args[1]);
          ChessyVFS.saveGit();
          return `Created branch ${escapeHtml(args[1])}`;
        }
        return repo.branches.map((b) => (b === repo.branch ? `<span class="g-ok">* ${escapeHtml(b)}</span>` : `  ${escapeHtml(b)}`)).join('\n');
      }
      if (sub === 'checkout') {
        const b = args[1] === '-b' ? args[2] : args[1];
        if (!b) return 'usage: git checkout [-b] <branch>';
        if (args[1] === '-b' && !repo.branches.includes(b)) repo.branches.push(b);
        if (!repo.branches.includes(b)) return `<span class="g-err">error: branch '${escapeHtml(b)}' not found</span>`;
        repo.branch = b;
        ChessyVFS.saveGit();
        return `Switched to branch '<span class="g-branch">${escapeHtml(b)}</span>'`;
      }
      return `git: '${escapeHtml(sub)}' is not implemented in Chessy GitBash v1.`;
    }

    function execute(raw) {
      const trimmed = raw.trim();
      writeHtml(promptHtml() + escapeHtml(raw));
      if (!trimmed) return;
      history.push(trimmed);
      histIdx = history.length;

      // Support echo "text" > file
      const redir = trimmed.match(/^echo\s+(.+?)\s*(>>?)\s*(\S+)$/);
      if (redir) {
        const text = redir[1].replace(/^["']|["']$/g, '') + '\n';
        const fp = ChessyVFS.normalize(cwd, redir[3]);
        const finalTxt = redir[2] === '>>' ? (ChessyVFS.read(fp) || '') + text : text;
        const res = ChessyVFS.write(fp, finalTxt);
        if (!res.ok) writeHtml(`<span class="g-err">${escapeHtml(res.error)}</span>`);
        return;
      }

      const tokens = trimmed.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
      const cmd = tokens[0];
      const args = tokens.slice(1).map((t) => t.replace(/^["']|["']$/g, ''));

      switch (cmd) {
        case 'clear':
          out.innerHTML = '';
          break;
        case 'help':
          writeHtml([
            '<span class="g-ok">ChessyOS GitBash — Comandos disponibles:</span>',
            '  ls, cd, pwd, cat, echo, mkdir, touch, rm, grep, clear, history',
            '  vim <archivo>, vi <archivo>   (abre Vim con el mismo VFS)',
            '  git <init|status|add|commit|log|branch|checkout>',
            '  whoami, uname, date, neofetch, distros',
            '  open <antistress|chessyware|wallpapers|trainer|agents>'
          ].join('\n'));
          break;
        case 'pwd':
          writeHtml(escapeHtml(cwd));
          break;
        case 'whoami':
          writeHtml(escapeHtml(getNick()) + ' <span class="g-dim">(locked 🔒)</span>');
          break;
        case 'uname':
          writeHtml(args.includes('-a')
            ? 'Linux chessyos 6.12-chessyos #1 SMP PREEMPT_DYNAMIC x86_64 ChessyOS'
            : 'Linux');
          break;
        case 'date':
          writeHtml(new Date().toString());
          break;
        case 'history':
          writeHtml(history.map((h, i) => `  ${i + 1}  ${escapeHtml(h)}`).join('\n'));
          break;
        case 'neofetch':
          writeHtml(neofetch());
          break;
        case 'distros':
          writeHtml(escapeHtml(ChessyVFS.read('/usr/share/chessyos/distros.md') || ''));
          break;
        case 'ls': {
          const target = ChessyVFS.normalize(cwd, args[0] || '.');
          const list = ChessyVFS.list(target);
          if (!list) writeHtml(`<span class="g-err">ls: cannot access '${escapeHtml(args[0] || target)}': Not a directory</span>`);
          else {
            writeHtml(list.map((name) => {
              const full = target === '/' ? '/' + name : target + '/' + name;
              const isDir = ChessyVFS.get(full)?.type === 'dir';
              return isDir ? `<span class="g-dir">${escapeHtml(name)}/</span>` : escapeHtml(name);
            }).join('  '));
          }
          break;
        }
        case 'cd': {
          const target = ChessyVFS.normalize(cwd, args[0] || '~');
          const node = ChessyVFS.get(target);
          if (!node || node.type !== 'dir') {
            writeHtml(`<span class="g-err">bash: cd: ${escapeHtml(args[0] || target)}: No such directory</span>`);
          } else {
            cwd = target;
            refreshPrompt();
          }
          break;
        }
        case 'cat': {
          if (!args[0]) { writeHtml('usage: cat <file>'); break; }
          const fp = ChessyVFS.normalize(cwd, args[0]);
          const txt = ChessyVFS.read(fp);
          if (txt === null) writeHtml(`<span class="g-err">cat: ${escapeHtml(args[0])}: No such file</span>`);
          else writeHtml(escapeHtml(txt.replace(/\n$/, '')));
          break;
        }
        case 'echo':
          writeHtml(escapeHtml(args.join(' ')));
          break;
        case 'mkdir': {
          if (!args[0]) { writeHtml('usage: mkdir <dir>'); break; }
          const res = ChessyVFS.mkdir(ChessyVFS.normalize(cwd, args[0]));
          if (!res.ok) writeHtml(`<span class="g-err">${escapeHtml(res.error)}</span>`);
          break;
        }
        case 'touch': {
          if (!args[0]) { writeHtml('usage: touch <file>'); break; }
          const fp = ChessyVFS.normalize(cwd, args[0]);
          if (!ChessyVFS.exists(fp)) {
            const res = ChessyVFS.write(fp, '');
            if (!res.ok) writeHtml(`<span class="g-err">${escapeHtml(res.error)}</span>`);
          }
          break;
        }
        case 'rm': {
          if (!args[0]) { writeHtml('usage: rm <file>'); break; }
          const res = ChessyVFS.rm(ChessyVFS.normalize(cwd, args[0]));
          if (!res.ok) writeHtml(`<span class="g-err">${escapeHtml(res.error)}</span>`);
          break;
        }
        case 'grep': {
          if (args.length < 2) { writeHtml('usage: grep <pattern> <file>'); break; }
          const fp = ChessyVFS.normalize(cwd, args[1]);
          const txt = ChessyVFS.read(fp);
          if (txt === null) { writeHtml(`<span class="g-err">grep: ${escapeHtml(args[1])}: No such file</span>`); break; }
          const hits = txt.split('\n').filter((l) => l.includes(args[0]));
          writeHtml(hits.length ? escapeHtml(hits.join('\n')) : '<span class="g-dim">(no matches)</span>');
          break;
        }
        case 'git':
          writeHtml(runGit(args));
          refreshPrompt();
          break;
        case 'vim':
        case 'vi': {
          const fp = ChessyVFS.normalize(cwd, args[0] || 'notas.txt');
          desktopApi.openWindow('vim', { filePath: fp });
          writeHtml(`<span class="g-ok">Opening Vim: ${escapeHtml(fp)}</span>`);
          break;
        }
        case 'open':
          if (args[0]) desktopApi.openWindow(args[0]);
          break;
        default:
          writeHtml(`<span class="g-err">bash: ${escapeHtml(cmd)}: command not found</span> (escribe <span class="g-ok">help</span>)`);
      }
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = input.value;
        input.value = '';
        ChessyAudio.clack();
        execute(val);
      } else if (e.key === 'ArrowUp') {
        if (histIdx > 0) { histIdx--; input.value = history[histIdx] || ''; }
        e.preventDefault();
      } else if (e.key === 'ArrowDown') {
        if (histIdx < history.length - 1) { histIdx++; input.value = history[histIdx] || ''; }
        else { histIdx = history.length; input.value = ''; }
        e.preventDefault();
      }
    });

    root.addEventListener('click', () => input.focus());

    writeHtml(neofetch());
    writeHtml(`<span class="g-dim">Escribe </span><span class="g-ok">help</span><span class="g-dim"> para comandos, </span><span class="g-ok">git status</span><span class="g-dim">, o </span><span class="g-ok">vim README.md</span><span class="g-dim">.</span>\n`);
    refreshPrompt();
    setTimeout(() => input.focus(), 40);
  }

  global.createTerminalApp = createTerminalApp;
})(window);
