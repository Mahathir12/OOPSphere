import { Router } from './modules/router.js';
import { initThemeToggle } from './modules/theme.js';
import { Auth } from './modules/auth.js';
import { Pages } from './pages/index.js';
import { el } from './modules/utils.js';

const view = document.getElementById('view');
const sidebar = document.getElementById('sidebar');
const shell = document.getElementById('shell');
const mobileNavBtn = document.getElementById('mobileNavBtn');

initThemeToggle();

const auth = new Auth({
  authBtnEl: document.getElementById('authBtn'),
});
await auth.init();

/** Simple auth gate: pages that need login */
const AUTH_REQUIRED = new Set([
  'dashboard','series','notebook','cgpa','chat','announcements','hub','faculty','lab-cover','ai','settings','admin'
]);

function isAuthed(){
  return !!auth?.user;
}

function role(){
  return auth?.user?.role || 'student';
}

function buildSidebar(){
  const items = [
    { name:'dashboard', label:'Dashboard', icon:'🏠', auth:1 },
    { name:'series', label:'Series', icon:'📚', auth:1 },
        { name:'notebook', label:'Notebook', icon:'📝', auth:1 },
    { name:'cgpa', label:'CGPA', icon:'📊', auth:1 },
    { name:'announcements', label:'Announcements', icon:'📣', auth:1 },
    { name:'chat', label:'Chat', icon:'💬', auth:1 },
    { name:'hub', label:'Student HUB', icon:'🧠', auth:1 },
    { name:'faculty', label:'Teachers', icon:'👩‍🏫', auth:1 },
    { name:'lab-cover', label:'Lab Tools', icon:'🛠️', auth:1 },
    { name:'ai', label:'AI', icon:'✨', auth:1 },
    { name:'emergency', label:'Emergency', icon:'🚨', auth:0 },
    { name:'founders', label:'Founders', icon:'👥', auth:0 },
    { name:'settings', label:'Settings', icon:'⚙️', auth:1 },
  ];

  if (role() === 'admin') items.push({ name:'admin', label:'Admin', icon:'🛡️', auth:1 });

  const list = el(`<div class="side">
    <div class="side-top">
      <div class="side-brand">
        <img src="assets/icons/logo-192.png" alt="OOPSphere" />
        <div>
          <div class="side-title">OOPSphere</div>
          <div class="side-sub">RUET ECE Hub</div>
        </div>
      </div>
    </div>
    <div class="side-links" role="navigation"></div>
  </div>`);

  const links = list.querySelector('.side-links');
  items.forEach(it => {
    if (it.auth && !isAuthed()) return;
    const a = el(`<a class="side-link" href="#/${it.name}" data-route="${it.name}">
      <span class="side-ic">${it.icon}</span>
      <span>${it.label}</span>
    </a>`);
    links.appendChild(a);
  });

  sidebar.replaceChildren(list);
}

function applyShell(){
  const authed = isAuthed();
  shell.classList.toggle('shell-authed', authed);
  document.body.classList.toggle('authed', authed);

  // show/hide Dashboard link in top nav for non-authed users
  document.querySelectorAll('[data-auth="1"]').forEach(a=>{
    a.style.display = authed ? '' : 'none';
  });

  // role-restricted
  document.querySelectorAll('[data-role="admin"]').forEach(a=>{
    a.style.display = (authed && role()==='admin') ? '' : 'none';
  });

  buildSidebar();
}

// initial
applyShell();

// keep shell synced when auth changes (demo + firebase)
window.addEventListener('storage', (e) => {
  if (e.key === 'oopsphere_demo_user') applyShell();
});

auth.onChange?.(() => applyShell());
window.addEventListener('oopsphere-auth-changed', ()=> applyShell());


/** Three-dot menu */
const moreBtn = document.getElementById('moreBtn');
const moreMenu = document.getElementById('moreMenu');
function closeMenu(){
  moreMenu?.classList.remove('open');
  moreBtn?.setAttribute('aria-expanded','false');
}
function toggleMenu(){
  if (!moreMenu) return;
  const open = moreMenu.classList.toggle('open');
  moreBtn?.setAttribute('aria-expanded', String(open));
}
moreBtn?.addEventListener('click', (e)=>{ e.preventDefault(); e.stopPropagation(); toggleMenu(); });
document.addEventListener('click', ()=> closeMenu());
moreMenu?.addEventListener('click', ()=> closeMenu());

/** Mobile sidebar toggle */
mobileNavBtn?.addEventListener('click', ()=>{
  document.body.classList.toggle('sidebar-open');
});

const router = new Router(async (route) => {
  // auth gate
  if (AUTH_REQUIRED.has(route.name) && !isAuthed()){
    // send to home with sign-in hint
    location.hash = '#/home';
    if (auth?.signIn) await auth.signIn();
    return;
  }

  // active link highlight
  document.querySelectorAll('[data-route]').forEach(a => a.classList.remove('active'));
  const link = document.querySelector(`[data-route="${route.name}"]`);
  if (link) link.classList.add('active');

  // sidebar active
  document.querySelectorAll('.side-link').forEach(a => a.classList.remove('active'));
  const s = document.querySelector(`.side-link[data-route="${route.name}"]`);
  if (s) s.classList.add('active');

  // render
  const page = Pages[route.name] || Pages.home;
  view.innerHTML = '';
  await page.render({ el: view, auth, route });

  // close sidebar on navigation (mobile)
  document.body.classList.remove('sidebar-open');
  closeMenu();
});

router.start();

if (!location.hash) location.hash = '#/home';

window.__OOPSphere = { auth, router };
