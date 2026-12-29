/* ChessyOS v1 — Entry point */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const desktop = createDesktop();
    document.addEventListener('pointerdown', () => ChessyAudio.unlock(), { once: true });

    ChessyBoot.runBootSplash(() => {
      const locked = localStorage.getItem(ChessyBoot.LOCK_KEY);
      if (locked) {
        desktop.show();
      } else {
        ChessyBoot.startProfessorLinux({
          replayOnly: false,
          onComplete: () => desktop.show()
        });
      }
    });
  });
})();
