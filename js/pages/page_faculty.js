import { el, escapeHtml } from '../modules/utils.js';

export const facultyPage = {
  title: 'Teachers',
  sub: 'RUET ECE faculty directory (from syllabus) + your own additions',
  async render({ el: mount }){
    const data = await fetch('data/ruet_ece_faculty.json').then(r => r.json()).catch(() => ({ faculty: [] }));
    const state = load();
    const merged = mergeFaculty(data.faculty || [], state.custom || []);

    const root = el(`
      <div class="grid cols-2">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Faculty Directory</div>
              <div class="muted">Search and view teacher information. You can add custom entries too.</div>
            </div>
            <div class="row">
              <input class="input" id="q" placeholder="Search name / designation..." />
            </div>
          </div>
          <div id="list" class="list"></div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Add teacher</div>
              <div class="muted">For demo/local use. In Firebase mode, you can store this in the database later.</div>
            </div>
          </div>

          <div class="form">
            <label class="label">Name</label>
            <input class="input" id="name" placeholder="Teacher name" />
            <label class="label">Designation</label>
            <input class="input" id="des" placeholder="Assistant Professor / Lecturer..." />
            <label class="label">Degrees (one per line)</label>
            <textarea class="textarea" id="deg" rows="5" placeholder="B.Sc...
M.Sc...
PhD..."></textarea>

            <div class="row">
              <button class="btn primary" id="add">Add</button>
              <button class="btn danger" id="clear">Clear custom list</button>
            </div>
          </div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const q = root.querySelector('#q');
    const list = root.querySelector('#list');

    const renderList = () => {
      const term = (q.value || '').toLowerCase();
      const items = merged.filter(t => {
        const blob = `${t.name} ${t.designation} ${(t.degrees||[]).join(' ')}`.toLowerCase();
        return blob.includes(term);
      });

      list.innerHTML = items.map(t => `
        <div class="list-item">
          <div class="row space">
            <div>
              <div class="h2">${escapeHtml(t.name)}</div>
              <div class="muted">${escapeHtml(t.designation || '')}</div>
            </div>
          </div>
          ${(t.degrees && t.degrees.length) ? `<ul class="bullets">${t.degrees.map(d => `<li>${escapeHtml(d)}</li>`).join('')}</ul>` : ``}
        </div>
      `).join('') || `<div class="muted">No teachers found.</div>`;
    };

    q.addEventListener('input', renderList);
    renderList();

    root.querySelector('#add').addEventListener('click', () => {
      const name = root.querySelector('#name').value.trim();
      const des = root.querySelector('#des').value.trim();
      const deg = root.querySelector('#deg').value.split('\n').map(s => s.trim()).filter(Boolean);

      if (!name) return alert('Please enter a name.');
      state.custom = state.custom || [];
      state.custom.push({ name, designation: des, degrees: deg });
      save(state);
      location.hash = '#/faculty';
    });

    root.querySelector('#clear').addEventListener('click', () => {
      if (!confirm('Clear custom teacher entries?')) return;
      state.custom = [];
      save(state);
      location.hash = '#/faculty';
    });
  }
};

const KEY='oopsphere_faculty';

function load(){
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
function save(s){
  localStorage.setItem(KEY, JSON.stringify(s));
}

function mergeFaculty(base, custom){
  const out = [];
  const seen = new Set();
  for (const t of base || []){
    const k = (t.name||'').toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(t);
  }
  for (const t of custom || []){
    const k = (t.name||'').toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(t);
  }
  return out;
}
