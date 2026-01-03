import { fetchJson, el, escapeHtml } from '../modules/utils.js';

const KEY = 'oopsphere_hub_local';

export const hubPage = {
  title: 'Student HUB',
  sub: 'Resources, calendars, links, lab manuals, and more',
  async render({ el: mount, auth }){
    const base = await fetchJson('data/hub/items.json');
    const local = JSON.parse(localStorage.getItem(KEY) || '[]');
    const items = [...local, ...base];

    const root = el(`
      <div class="grid cols-2">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Resources</div>
              <div class="muted">Official links + student tools</div>
            </div>
            <span class="badge">${items.length} items</span>
          </div>
          <div class="card-b" id="list"></div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Add to HUB</div>
              <div class="muted">Teacher/Admin (or demo local)</div>
            </div>
          </div>
          <div class="card-b" id="panel"></div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const list = root.querySelector('#list');
    list.innerHTML = items.map((x,i)=>`
      <div class="card" style="padding:12px;border-radius:16px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;gap:10px;">
          <div>
            <div><b>${escapeHtml(x.title)}</b> <span class="badge">${escapeHtml(x.type || 'link')}</span></div>
            <div class="muted" style="margin-top:6px;">${escapeHtml(x.desc || '')}</div>
            ${x.url ? `<div class="muted" style="margin-top:6px;"><a href="${escapeHtml(x.url)}" target="_blank" rel="noopener">Open</a></div>` : ''}
          </div>
        </div>
      </div>
    `).join('');

    const panel = root.querySelector('#panel');
    const canPost = auth.isTeacher() || auth.isAdmin() || auth.mode==='demo';
    if (!canPost){
      panel.innerHTML = `<div class="muted">Sign in as Teacher/Admin to add items.</div>`;
      return;
    }
    panel.innerHTML = `
      <input class="input" id="title" placeholder="Title" />
      <div style="height:10px"></div>
      <textarea class="textarea" id="desc" placeholder="Description"></textarea>
      <div style="height:10px"></div>
      <div class="row">
        <select class="select" id="type">
          <option value="notice">Notice</option>
          <option value="resource">Resource</option>
          <option value="pdf">PDF link</option>
          <option value="calendar">Calendar</option>
          <option value="tool">Tool</option>
          <option value="link">Link</option>
        </select>
        <input class="input" id="url" placeholder="URL (optional)" />
      </div>
      <div style="height:10px"></div>
      <button class="btn" id="addBtn">Add (local demo)</button>
      <div class="muted" style="margin-top:10px;">Firebase sync for HUB can be added later. For now, items are stored locally in the browser.</div>
    `;
    panel.querySelector('#addBtn').addEventListener('click', () => {
      const t = panel.querySelector('#title').value.trim();
      const d = panel.querySelector('#desc').value.trim();
      const type = panel.querySelector('#type').value;
      const url = panel.querySelector('#url').value.trim();
      if (!t) return alert('Title required');
      const local = JSON.parse(localStorage.getItem(KEY) || '[]');
      local.unshift({ title:t, desc:d, type, url:url||null, addedAt:new Date().toISOString() });
      localStorage.setItem(KEY, JSON.stringify(local));
      location.hash = '#/hub';
    });
  }
};
