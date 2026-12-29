/* ChessyOS v1 — Shared Virtual Filesystem + Git State (persisted in localStorage) */
(function (global) {
  const STORAGE_KEY = 'chessyos_vfs_v1';

  function defaultTree() {
    return {
      '/': { type: 'dir', children: ['home', 'etc', 'usr'] },
      '/etc': { type: 'dir', children: ['os-release', 'hostname', 'chessyos-nickname'] },
      '/etc/hostname': { type: 'file', content: 'chessyos\n' },
      '/etc/os-release': {
        type: 'file',
        content: [
          'NAME="ChessyOS"',
          'VERSION="1.0 (Blue Cheese)"',
          'ID=chessyos',
          'PRETTY_NAME="ChessyOS v1.0 — kernel.org LTS"',
          'LOGO=blue-cheese-chip'
        ].join('\n') + '\n'
      },
      '/etc/chessyos-nickname': {
        type: 'file',
        readonly: true,
        content: (localStorage.getItem('chessyos_nickname_locked') || 'trainer') + '\n'
      },
      '/usr': { type: 'dir', children: ['share'] },
      '/usr/share': { type: 'dir', children: ['chessyos'] },
      '/usr/share/chessyos': { type: 'dir', children: ['distros.md'] },
      '/usr/share/chessyos/distros.md': {
        type: 'file',
        content: [
          '# Guía rápida del Professor Linux',
          '- Debian: roca estable, abuela de Ubuntu y Mint.',
          '- Arch: rolling release, minimalista y educativa.',
          '- Fedora: tecnología moderna y base de RHEL.',
          '- Ubuntu: amigable para principiantes.',
          '- NixOS: sistema declarativo y reproducible.',
          '- Alpine: diminuta y ultra rápida para contenedores.',
          '- ChessyOS: ¡tu Linux de queso azul con juegos y vim!'
        ].join('\n') + '\n'
      },
      '/home': { type: 'dir', children: ['trainer'] },
      '/home/trainer': { type: 'dir', children: ['ChessyOS', 'notas.txt'] },
      '/home/trainer/notas.txt': {
        type: 'file',
        content: [
          'Bienvenido a ChessyOS v1.0!',
          'Prueba editar este archivo con: vim notas.txt',
          'Comandos de GitBash: ls, cd, cat, mkdir, touch, grep, git status, neofetch'
        ].join('\n') + '\n'
      },
      '/home/trainer/ChessyOS': { type: 'dir', children: ['README.md', 'kernel.c'] },
      '/home/trainer/ChessyOS/README.md': {
        type: 'file',
        content: [
          '# ChessyOS v1.0 (Blue Cheese Edition)',
          'Mi propio Linux compilado desde kernel.org.',
          'Logo: chip de queso azul.',
          'Intro: Professor Linux (estilo Pokémon).'
        ].join('\n') + '\n'
      },
      '/home/trainer/ChessyOS/kernel.c': {
        type: 'file',
        content: [
          '#include <linux/kernel.h>',
          '',
          'void chessyos_boot(const char *nickname) {',
          '    printk(KERN_INFO "ChessyOS v1.0 listo para %s!\\n", nickname);',
          '}'
        ].join('\n') + '\n'
      }
    };
  }

  function defaultGit() {
    return {
      repos: {
        '/home/trainer/ChessyOS': {
          branch: 'main',
          branches: ['main'],
          staged: [],
          commits: [
            {
              hash: 'b1u3chz',
              msg: 'init: ChessyOS v1.0 blue cheese chip edition',
              author: 'Professor Linux',
              date: '2026-12-26'
            }
          ],
          snapshot: {
            'README.md': defaultTree()['/home/trainer/ChessyOS/README.md'].content,
            'kernel.c': defaultTree()['/home/trainer/ChessyOS/kernel.c'].content
          }
        }
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { tree: defaultTree(), git: defaultGit() };
  }

  let state = loadState();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function normalize(cwd, path) {
    if (!path || path === '') return cwd;
    if (path === '~') return '/home/trainer';
    if (path.startsWith('~/')) path = '/home/trainer/' + path.slice(2);
    const raw = path.startsWith('/') ? path : cwd + '/' + path;
    const parts = [];
    for (const seg of raw.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    return '/' + parts.join('/');
  }

  function parentOf(p) {
    if (p === '/') return '/';
    const idx = p.lastIndexOf('/');
    return idx <= 0 ? '/' : p.slice(0, idx);
  }

  function nameOf(p) {
    if (p === '/') return '/';
    return p.slice(p.lastIndexOf('/') + 1);
  }

  const ChessyVFS = {
    HOME: '/home/trainer',
    normalize,
    parentOf,
    nameOf,
    get(p) {
      return state.tree[p] || null;
    },
    exists(p) {
      return Boolean(state.tree[p]);
    },
    list(p) {
      const node = state.tree[p];
      if (!node || node.type !== 'dir') return null;
      return [...node.children].sort();
    },
    read(p) {
      const node = state.tree[p];
      if (!node || node.type !== 'file') return null;
      return node.content;
    },
    write(p, content) {
      const existing = state.tree[p];
      if (existing && existing.readonly) {
        return { ok: false, error: `Permission denied: ${p} is read-only (locked!)` };
      }
      if (existing && existing.type === 'dir') {
        return { ok: false, error: `${p}: Is a directory` };
      }
      const par = parentOf(p);
      const parNode = state.tree[par];
      if (!parNode || parNode.type !== 'dir') {
        return { ok: false, error: `No such directory: ${par}` };
      }
      state.tree[p] = { type: 'file', content };
      const nm = nameOf(p);
      if (!parNode.children.includes(nm)) parNode.children.push(nm);
      save();
      return { ok: true };
    },
    syncNickname(nick) {
      state.tree['/etc/chessyos-nickname'] = {
        type: 'file',
        readonly: true,
        content: nick + '\n'
      };
      save();
    },
    mkdir(p) {
      if (state.tree[p]) return { ok: false, error: `File exists: ${p}` };
      const par = parentOf(p);
      const parNode = state.tree[par];
      if (!parNode || parNode.type !== 'dir') {
        return { ok: false, error: `No such directory: ${par}` };
      }
      state.tree[p] = { type: 'dir', children: [] };
      parNode.children.push(nameOf(p));
      save();
      return { ok: true };
    },
    rm(p) {
      const node = state.tree[p];
      if (!node) return { ok: false, error: `No such file or directory: ${p}` };
      if (node.readonly) return { ok: false, error: `Permission denied: ${p} is locked!` };
      if (node.type === 'dir' && node.children.length > 0) {
        return { ok: false, error: `Directory not empty: ${p}` };
      }
      const parNode = state.tree[parentOf(p)];
      if (parNode) {
        parNode.children = parNode.children.filter((c) => c !== nameOf(p));
      }
      delete state.tree[p];
      save();
      return { ok: true };
    },
    getGitRepo(cwd) {
      let cur = cwd;
      while (true) {
        if (state.git.repos[cur]) return { path: cur, repo: state.git.repos[cur] };
        if (cur === '/') return null;
        cur = parentOf(cur);
      }
    },
    initGit(cwd) {
      if (!state.git.repos[cwd]) {
        state.git.repos[cwd] = {
          branch: 'main',
          branches: ['main'],
          staged: [],
          commits: [],
          snapshot: {}
        };
        save();
        return `Initialized empty Git repository in ${cwd}/.git/`;
      }
      return `Reinitialized existing Git repository in ${cwd}/.git/`;
    },
    listRepoFiles(repoPath) {
      const out = [];
      function walk(dir, rel) {
        const node = state.tree[dir];
        if (!node || node.type !== 'dir') return;
        for (const c of node.children) {
          const full = dir === '/' ? '/' + c : dir + '/' + c;
          const r = rel ? rel + '/' + c : c;
          if (state.tree[full]?.type === 'dir') walk(full, r);
          else out.push(r);
        }
      }
      walk(repoPath, '');
      return out.sort();
    },
    saveGit() {
      save();
    },
    reset() {
      state = { tree: defaultTree(), git: defaultGit() };
      save();
    }
  };

  global.ChessyVFS = ChessyVFS;
})(window);
