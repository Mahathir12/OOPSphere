import { el } from '../modules/utils.js';
import { Auth } from '../modules/auth.js';

function pill(text){
  return el(`<span class="badge" style="border-radius:999px;padding:6px 10px;">${text}</span>`);
}

export const homePage = {
  title: 'Home',
  sub: 'RUET ECE Student Virtual Hub',
  async render({ el: mount, auth }){
    const isIn = !!auth?.user;

    const root = el(`
      <div class="stack">
        <section class="hero hero-v5">
          <div class="hero-left">
            <div class="kicker">
              <span class="badge">OOPSphere</span>
              <span class="muted">RUET ECE • Student Virtual Hub</span>
            </div>

            <h1 class="hero-title">
              Your <span class="grad">daily</span> academic cockpit — built for RUET ECE.
            </h1>

            <p class="hero-lead">
              Track CGPA from the official syllabus, keep a OneNote‑style notebook, practice series questions,
              get important announcements, and stay connected with batch & subject spaces — all in one place.
            </p>

            <div class="hero-cta">
              <a class="btn btn-primary" href="#/${isIn ? 'dashboard' : 'home'}" id="primaryCta">
                ${isIn ? 'Open Dashboard' : 'Sign in to start'}
              </a>
              <a class="btn" href="#/founders">About OOPSphere</a>
            </div>

            <div class="hero-pills" id="pills"></div>

            <div class="hero-note muted">
              Tip: After signing in, you’ll get the full dashboard with all modules on the left sidebar.
              You can edit all texts later.
            </div>
          </div>

          <div class="hero-right">
            <div class="hero-visual">
              <img src="assets/illustrations/hero_big.svg" alt="OOPSphere illustration" />
            </div>
          </div>
        </section>

        <section class="grid cols-3">
          <div class="card">
            <div class="h2">Syllabus‑based CGPA</div>
            <div class="muted">Preloaded semesters + credits from RUET ECE syllabus. Edit courses anytime. Target planner included.</div>
          </div>
          <div class="card">
            <div class="h2">Notebook like OneNote</div>
            <div class="muted">Notebooks → Sections → Pages, rich text + markdown toggle, tags, templates, export & backups.</div>
          </div>
          <div class="card">
            <div class="h2">Announcements to Profile</div>
            <div class="muted">Teacher/Admin posts go directly to each student’s inbox. Pin important notices and never miss updates.</div>
          </div>
        </section>

        <section class="card">
          <div class="card-h">
            <div>
              <div class="h1">What you can do inside</div>
              <div class="muted">Everything from OOPQuizBot + more, redesigned for RUET ECE.</div>
            </div>
            <span class="badge">Dark / Light • Mobile</span>
          </div>
          <div class="card-b">
            <div class="grid cols-2">
              <ul class="list">
                <li><b>Series Questions</b> (all years) + quizzes + progress</li>
                <li><b>Student Chat</b> (batch + subject rooms)</li>
                <li><b>Student HUB</b> (resources, calendars, notices)</li>
                <li><b>Emergency Directory</b> (part‑by‑part)</li>
              </ul>
              <ul class="list">
                <li><b>Lab Cover Generator</b> (classic formal RUET style)</li>
                <li><b>Demo AI</b> (sample answers + upgrade path)</li>
                <li><b>Teachers Directory</b> (searchable + editable)</li>
                <li><b>Admin Panel</b> (roles, moderation, content)</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    `);

    const pillsEl = root.querySelector('#pills');
    ['CGPA', 'Notebook', 'Series', 'Chat', 'Announcements', 'Lab Tools'].forEach(t => pillsEl.appendChild(pill(t)));

    // If not signed in, clicking CTA triggers auth flow
    const cta = root.querySelector('#primaryCta');
    if (!isIn){
      cta.addEventListener('click', async (e)=>{
        e.preventDefault();
        await auth.signIn();
      });
    }

    mount.replaceChildren(root);
  }
};
