import { fetchJson, el, escapeHtml } from '../modules/utils.js';

export const emergencyPage = {
  title: 'Emergency',
  sub: 'Part-by-part emergency info directory',
  async render({ el: mount }){
    const data = await fetchJson('data/emergency/emergency.json');

    const root = el(`
      <div class="card">
        <div class="card-h">
          <div>
            <div class="h1">Emergency Directory</div>
            <div class="muted">Always accessible</div>
          </div>
          <span class="badge e">Important</span>
        </div>
        <div class="card-b" id="body"></div>
      </div>
    `);
    mount.appendChild(root);

    const body = root.querySelector('#body');
    body.innerHTML = data.sections.map(sec => `
      <div class="card" style="padding:14px;border-radius:16px;margin-bottom:12px;">
        <div class="h2">${escapeHtml(sec.title)}</div>
        <div class="muted" style="margin-top:6px;">${escapeHtml(sec.note || '')}</div>
        <div style="height:10px"></div>
        ${sec.items.map(it => `
          <div class="card" style="padding:12px;border-radius:14px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;gap:10px;">
              <div><b>${escapeHtml(it.name)}</b></div>
              <span class="badge">${escapeHtml(it.type || 'contact')}</span>
            </div>
            <div class="muted" style="margin-top:6px;">
              ${it.phone ? `Phone: <b>${escapeHtml(it.phone)}</b><br/>` : ''}
              ${it.location ? `Location: ${escapeHtml(it.location)}<br/>` : ''}
              ${it.note ? `${escapeHtml(it.note)}` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `).join('');
  }
};
