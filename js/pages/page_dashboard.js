import { fetchJson, el } from '../modules/utils.js';

export const dashboardPage = {
  title: 'Dashboard',
  sub: 'Daily routine, quick access, and profile inbox',
  async render({ el: mount, auth }){
    const routine = await fetchJson('data/demo/routine.json');
    const hub = await fetchJson('data/hub/items.json');

    const root = el(`
      <div class="grid cols-2">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Today</div>
              <div class="muted">Your routine & priorities</div>
            </div>
            <span class="badge">Batch ${auth.user?.batch || '—'}</span>
          </div>
          <div class="card-b" id="routineBox"></div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Quick actions</div>
              <div class="muted">Jump to what you need</div>
            </div>
            <span class="badge">OOPSphere</span>
          </div>
          <div class="card-b">
            <div class="grid cols-2">
              <a class="card" href="#/notebook" style="padding:14px;border-radius:16px;">
                <div class="h2">Notebook</div>
                <div class="muted">OneNote-style notes</div>
              </a>
              <a class="card" href="#/series" style="padding:14px;border-radius:16px;">
                <div class="h2">Series & Quizzes</div>
                <div class="muted">Practice + progress</div>
              </a>
              <a class="card" href="#/lab-cover" style="padding:14px;border-radius:16px;">
                <div class="h2">Lab Cover</div>
                <div class="muted">Generate PDF cover</div>
              </a>
              <a class="card" href="#/announcements" style="padding:14px;border-radius:16px;">
                <div class="h2">Announcements</div>
                <div class="muted">Inbox & notices</div>
              </a>
            </div>

            <div style="height:12px"></div>

            <div class="card" style="padding:14px;border-radius:16px;">
              <div class="h2">Student HUB spotlight</div>
              <div class="muted" id="hubSpot"></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Announcements</div>
              <div class="muted">Delivered directly to your profile inbox</div>
            </div>
            <a class="btn ghost" href="#/announcements">Open inbox</a>
          </div>
          <div class="card-b" id="inboxPreview"></div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Study goals</div>
              <div class="muted">Small daily wins</div>
            </div>
            <span class="badge">Demo</span>
          </div>
          <div class="card-b">
            <div class="muted">Tip: Use <span class="kbd">Notebook → Templates</span> to quickly write lecture notes, viva Q/A, and lab drafts.</div>
            <div style="height:10px"></div>
            <ul class="muted">
              <li>Finish 10 MCQs from Series-2</li>
              <li>Write formulas page for Circuit Theory</li>
              <li>Generate lab cover for next submission</li>
            </ul>
          </div>
        </div>
      </div>
    `);

    mount.appendChild(root);

    // routine
    const rb = root.querySelector('#routineBox');
    rb.innerHTML = routine.items.map(x => `
      <div class="card" style="padding:12px;border-radius:14px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;">
          <div><b>${x.time}</b> · ${x.title}</div>
          <span class="badge">${x.type}</span>
        </div>
        <div class="muted" style="margin-top:6px;">${x.note}</div>
      </div>
    `).join('');

    // hub spotlight
    const pick = hub[Math.floor(Math.random()*hub.length)];
    root.querySelector('#hubSpot').textContent = `${pick.title} — ${pick.desc}`;

    // inbox preview
    const ib = root.querySelector('#inboxPreview');
    const items = await getInbox(auth);
    if (!items.length){
      ib.innerHTML = `<div class="muted">No announcements yet. Teacher/Admin posts will appear here.</div>`;
    }else{
      ib.innerHTML = items.slice(0,4).map(a => `
        <div class="card" style="padding:12px;border-radius:14px;margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;gap:10px;">
            <div><b>${a.title}</b></div>
            <span class="badge ${a.priority==='emergency'?'e':(a.priority==='important'?'p':'')}">${a.priority || 'normal'}</span>
          </div>
          <div class="muted" style="margin-top:6px;">${a.category || 'general'} · ${a.when}</div>
        </div>
      `).join('');
    }
  }
};

async function getInbox(auth){
  // Firebase inbox if available; fallback to demo JSON + local flags
  if (auth.mode === 'firebase' && auth.user?.uid){
    const rows = await auth.fb.listInbox(auth.user.uid, 20);
    // hydrate with announcement bodies
    // keep preview simple
    return rows.map(r => ({
      title: r.title || 'Announcement',
      priority: r.priority || 'normal',
      category: r.category || 'general',
      when: '(delivered)'
    }));
  }
  const demo = await fetchJson('data/announcements/demo.json');
  // filter for batch/all
  const batch = String(auth.user?.batch || '23');
  const list = demo.filter(a => a.target.type === 'all' || (a.target.type==='batch' && String(a.target.value)===batch));
  return list.map(a => ({ title:a.title, priority:a.priority, category:a.category, when:a.createdAt }));
}
