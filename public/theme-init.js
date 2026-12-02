// Aplica o tema salvo (claro/escuro/sistema) antes do Angular iniciar.
(function () {
  try {
    var pref = localStorage.getItem('ed-theme') || 'system';
    var dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.style.colorScheme = dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0f1626' : '#f7f3ec');
  } catch (e) {
    /* sem acesso ao armazenamento: mantém o tema claro */
  }
})();
