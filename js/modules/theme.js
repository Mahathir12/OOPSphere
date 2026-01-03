const KEY = 'oopsphere_theme';

export function setTheme(theme){
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(KEY, theme);
}

export function initThemeToggle(){
  const saved = localStorage.getItem(KEY) || 'dark';
  setTheme(saved);
  const btn = document.getElementById('toggleThemeBtn');
  btn?.addEventListener('click', () => {
    const curr = document.documentElement.getAttribute('data-theme') || 'dark';
    setTheme(curr === 'dark' ? 'light' : 'dark');
  });
}
