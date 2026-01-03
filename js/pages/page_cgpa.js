import { el, escapeHtml } from '../modules/utils.js';

const KEY = 'oopsphere_cgpa_v2';

const SEM_LABELS = {
  1: '1st Year • Odd (Semester 1)',
  2: '1st Year • Even (Semester 2)',
  3: '2nd Year • Odd (Semester 3)',
  4: '2nd Year • Even (Semester 4)',
  5: '3rd Year • Odd (Semester 5)',
  6: '3rd Year • Even (Semester 6)',
  7: '4th Year • Odd (Semester 7)',
  8: '4th Year • Even (Semester 8)',
};

const GRADE_POINTS = [
  ['A+', 4.00],
  ['A', 3.75],
  ['A-', 3.50],
  ['B+', 3.25],
  ['B', 3.00],
  ['B-', 2.75],
  ['C+', 2.50],
  ['C', 2.25],
  ['D', 2.00],
  ['F', 0.00],
];

export const cgpaPage = {
  title: 'CGPA Counter',
  sub: 'Syllabus-based GPA/CGPA with preloaded subjects (editable)',
  async render({ el: mount }){
    const syllabus = await fetch('data/ruet_ece_semesters.json').then(r => r.json()).catch(() => null);
    const state = load();

    const root = el(`
      <div class="grid cols-2">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Semester GPA</div>
              <div class="muted">Select a semester template (RUET ECE syllabus), choose grades, and compute GPA.</div>
            </div>
            <div class="row">
              <select class="select" id="semSel"></select>
              <button class="btn" id="resetSem">Reset</button>
            </div>
          </div>

          <div class="muted small">
            Rule: GPA excludes courses with grade <b>F</b> from the GPA computation (as per syllabus rule).
          </div>

          <div class="sp"></div>
          <div class="table-wrap">
            <table class="table" id="tbl">
              <thead>
                <tr>
                  <th style="width:120px">Code</th>
                  <th>Course Title</th>
                  <th style="width:90px">Credit</th>
                  <th style="width:120px">Grade</th>
                  <th style="width:80px"></th>
                </tr>
              </thead>
              <tbody></tbody>
            </table>
          </div>

          <div class="row space mt">
            <button class="btn" id="addRow">+ Add course</button>
            <div class="row">
              <div class="pill" id="semCredits">Credits: 0.00</div>
              <div class="pill" id="semGpa">GPA: 0.00</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">CGPA & Planner</div>
              <div class="muted">Compute CGPA from saved semesters and plan a target.</div>
            </div>
          </div>

          <div class="grid cols-2">
            <div class="card mini">
              <div class="h2">Current CGPA</div>
              <div class="big" id="cgpaNow">0.00</div>
              <div class="muted small" id="cgpaInfo">No semesters saved yet.</div>
            </div>
            <div class="card mini">
              <div class="h2">Credits completed</div>
              <div class="big" id="crNow">0.00</div>
              <div class="muted small">Based on courses with non-F grades.</div>
            </div>
          </div>

          <div class="sp"></div>
          <div class="h2">Target CGPA planner</div>
          <div class="muted small">Estimate what GPA you need in the next semester to reach your target CGPA.</div>
          <div class="form mt">
            <label class="label">Target CGPA</label>
            <input class="input" id="target" type="number" step="0.01" min="0" max="4" value="3.50" />
            <label class="label">Next semester expected credits</label>
            <input class="input" id="nextCr" type="number" step="0.25" value="20.25" />
            <div class="row">
              <button class="btn primary" id="calcTarget">Calculate needed GPA</button>
              <button class="btn" id="export">Export backup</button>
              <label class="btn" for="importFile">Import</label>
              <input id="importFile" type="file" accept="application/json" style="display:none" />
            </div>
          </div>

          <div class="card mini mt">
            <div class="h2">Planner result</div>
            <div class="muted" id="plannerOut">—</div>
          </div>

          <div class="sp"></div>
          <div class="h2">Saved semesters</div>
          <div class="list" id="savedList"></div>
        </div>
      </div>
    `);

    mount.appendChild(root);

    // semester selector
    const semSel = root.querySelector('#semSel');
    semSel.innerHTML = Object.keys(SEM_LABELS).map(k => `<option value="${k}">${SEM_LABELS[k]}</option>`).join('');
    semSel.value = String(state.activeSemester || 1);

    const tbody = root.querySelector('#tbl tbody');
    const semCreditsEl = root.querySelector('#semCredits');
    const semGpaEl = root.querySelector('#semGpa');

    const loadTemplate = (sem) => {
      const semKey = String(sem);
      const base = (syllabus?.semesters?.[semKey] || []).map(c => ({
        code: c.code,
        title: c.title,
        credit: Number(c.credit || 0),
        grade: '',
        source: 'syllabus'
      }));

      const saved = state.semesters?.[semKey]?.rows || null;
      const rows = saved ? saved : base;

      state.activeSemester = Number(sem);
      state.semesters = state.semesters || {};
      state.semesters[semKey] = state.semesters[semKey] || {};
      state.semesters[semKey].rows = rows;
      save(state);
      renderTable();
      renderSummary();
      renderSaved();
    };

    const gradeOptions = () => {
      return `<option value="">—</option>` + GRADE_POINTS.map(([g,p]) => `<option value="${g}">${g} (${p.toFixed(2)})</option>`).join('');
    };

    const renderTable = () => {
      const semKey = String(semSel.value);
      const rows = (state.semesters?.[semKey]?.rows || []);
      tbody.innerHTML = rows.map((r, idx) => `
        <tr data-idx="${idx}">
          <td><input class="input sm" value="${escapeHtml(r.code || '')}" data-k="code" /></td>
          <td><input class="input sm" value="${escapeHtml(r.title || '')}" data-k="title" /></td>
          <td><input class="input sm" type="number" step="0.25" min="0" value="${Number(r.credit || 0)}" data-k="credit" /></td>
          <td>
            <select class="select sm" data-k="grade">
              ${gradeOptions()}
            </select>
          </td>
          <td class="right">
            <button class="btn tiny danger" data-act="del">Del</button>
          </td>
        </tr>
      `).join('');

      // set selected grades
      [...tbody.querySelectorAll('tr')].forEach(tr => {
        const idx = Number(tr.dataset.idx);
        const r = rows[idx];
        const sel = tr.querySelector('select[data-k="grade"]');
        sel.value = r.grade || '';
      });
    };

    const calcSemester = (rows) => {
      let pts = 0;
      let cr = 0;

      for (const r of rows){
        const credit = Number(r.credit || 0);
        if (!credit) continue;
        const gp = letterToPoint(r.grade);
        // Rule: exclude F from GPA calculation
        if (r.grade === 'F') continue;
        if (gp == null || r.grade === '') continue;
        pts += gp * credit;
        cr += credit;
      }
      const gpa = cr ? (pts / cr) : 0;
      return { credits: cr, gpa };
    };

    const renderSummary = () => {
      const semKey = String(semSel.value);
      const rows = (state.semesters?.[semKey]?.rows || []);
      const { credits, gpa } = calcSemester(rows);
      semCreditsEl.textContent = `Credits: ${credits.toFixed(2)}`;
      semGpaEl.textContent = `GPA: ${gpa.toFixed(2)}`;

      // store computed
      state.semesters[semKey].computed = { credits, gpa, updatedAt: Date.now() };
      save(state);
      renderCGPA();
    };

    const renderCGPA = () => {
      const sems = state.semesters || {};
      let totalPts = 0;
      let totalCr = 0;

      for (const k of Object.keys(SEM_LABELS)){
        const semKey = String(k);
        const rows = sems?.[semKey]?.rows || [];
        for (const r of rows){
          const credit = Number(r.credit || 0);
          if (!credit) continue;
          if (r.grade === 'F') continue; // exclude F per rule
          const gp = letterToPoint(r.grade);
          if (gp == null || r.grade === '') continue;
          totalPts += gp * credit;
          totalCr += credit;
        }
      }

      const cgpa = totalCr ? totalPts / totalCr : 0;

      root.querySelector('#cgpaNow').textContent = cgpa.toFixed(2);
      root.querySelector('#crNow').textContent = totalCr.toFixed(2);
      root.querySelector('#cgpaInfo').textContent = totalCr ? 'Computed from your saved grades.' : 'No semesters saved yet.';
    };

    const renderSaved = () => {
      const list = root.querySelector('#savedList');
      const sems = state.semesters || {};
      const items = Object.keys(SEM_LABELS).map(k => {
        const semKey = String(k);
        const computed = sems?.[semKey]?.computed || { credits: 0, gpa: 0 };
        return { sem: Number(k), label: SEM_LABELS[k], ...computed };
      }).filter(x => x.credits > 0 || x.gpa > 0);

      list.innerHTML = items.length ? items.map(it => `
        <div class="list-item">
          <div class="row space">
            <div>
              <div class="h2">${escapeHtml(it.label)}</div>
              <div class="muted small">Credits: ${it.credits.toFixed(2)} • GPA: ${it.gpa.toFixed(2)}</div>
            </div>
            <a class="btn tiny" href="#/cgpa" data-sem="${it.sem}">Open</a>
          </div>
        </div>
      `).join('') : `<div class="muted">No saved semesters yet. Select a semester and add grades.</div>`;

      list.querySelectorAll('a[data-sem]').forEach(a => {
        a.addEventListener('click', (e) => {
          const s = a.getAttribute('data-sem');
          semSel.value = s;
          loadTemplate(Number(s));
        });
      });
    };

    // events
    semSel.addEventListener('change', () => loadTemplate(Number(semSel.value)));

    tbody.addEventListener('input', (e) => {
      const tr = e.target.closest('tr');
      if (!tr) return;
      const idx = Number(tr.dataset.idx);
      const k = e.target.getAttribute('data-k');
      if (!k) return;

      const semKey = String(semSel.value);
      const rows = state.semesters?.[semKey]?.rows || [];
      const val = e.target.type === 'number' ? Number(e.target.value) : e.target.value;
      rows[idx][k] = (k === 'credit') ? Number(val || 0) : String(val);
      save(state);
      renderSummary();
    });

    tbody.addEventListener('change', (e) => {
      const tr = e.target.closest('tr');
      if (!tr) return;
      const idx = Number(tr.dataset.idx);
      const k = e.target.getAttribute('data-k');
      if (k !== 'grade') return;

      const semKey = String(semSel.value);
      const rows = state.semesters?.[semKey]?.rows || [];
      rows[idx].grade = e.target.value;
      save(state);
      renderSummary();
    });

    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act="del"]');
      if (!btn) return;
      const tr = e.target.closest('tr');
      const idx = Number(tr.dataset.idx);
      const semKey = String(semSel.value);
      const rows = state.semesters?.[semKey]?.rows || [];
      rows.splice(idx, 1);
      save(state);
      renderTable();
      renderSummary();
      renderSaved();
    });

    root.querySelector('#addRow').addEventListener('click', () => {
      const semKey = String(semSel.value);
      state.semesters = state.semesters || {};
      state.semesters[semKey] = state.semesters[semKey] || {};
      state.semesters[semKey].rows = state.semesters[semKey].rows || [];
      state.semesters[semKey].rows.push({ code: '', title: '', credit: 0, grade: '' });
      save(state);
      renderTable();
    });

    root.querySelector('#resetSem').addEventListener('click', () => {
      if (!confirm('Reset this semester to syllabus template (clears your grades for this semester)?')) return;
      const semKey = String(semSel.value);
      state.semesters = state.semesters || {};
      state.semesters[semKey] = { rows: null, computed: null };
      save(state);
      loadTemplate(Number(semSel.value));
    });

    // planner
    root.querySelector('#calcTarget').addEventListener('click', () => {
      const target = Number(root.querySelector('#target').value);
      const nextCr = Number(root.querySelector('#nextCr').value);
      if (isNaN(target) || isNaN(nextCr) || nextCr <= 0) return alert('Enter target CGPA and next credits.');

      const { cgpa, credits } = computeCGPAFromState(state);
      const needed = neededGpaForTarget({ currentCgpa: cgpa, currentCredits: credits, targetCgpa: target, nextCredits: nextCr });

      const out = root.querySelector('#plannerOut');
      if (needed == null){
        out.textContent = 'Not enough data yet. Add grades for at least one course.';
        return;
      }
      if (needed > 4){
        out.innerHTML = `You would need GPA <b>${needed.toFixed(2)}</b> which is above 4.00. Target may be unrealistic.`;
      } else {
        out.innerHTML = `You need approximately GPA <b>${needed.toFixed(2)}</b> next semester to reach CGPA <b>${target.toFixed(2)}</b>.`;
      }
    });

    // export/import
    root.querySelector('#export').addEventListener('click', () => {
      downloadJson('oopsphere_cgpa_backup.json', state);
    });

    root.querySelector('#importFile').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const txt = await file.text();
      try{
        const obj = JSON.parse(txt);
        localStorage.setItem(KEY, JSON.stringify(obj));
        location.hash = '#/cgpa';
      } catch {
        alert('Invalid backup file.');
      }
    });

    // init
    loadTemplate(Number(semSel.value));
    renderCGPA();
    renderSaved();
  }
};

function letterToPoint(letter){
  if (!letter) return null;
  const hit = GRADE_POINTS.find(([g]) => g === letter);
  return hit ? hit[1] : null;
}

function load(){
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
function save(s){
  localStorage.setItem(KEY, JSON.stringify(s));
}

function computeCGPAFromState(state){
  const sems = state.semesters || {};
  let totalPts = 0;
  let totalCr = 0;

  for (const k of Object.keys(SEM_LABELS)){
    const semKey = String(k);
    const rows = sems?.[semKey]?.rows || [];
    for (const r of rows){
      const credit = Number(r.credit || 0);
      if (!credit) continue;
      if (r.grade === 'F') continue;
      const gp = letterToPoint(r.grade);
      if (gp == null || r.grade === '') continue;
      totalPts += gp * credit;
      totalCr += credit;
    }
  }
  return { cgpa: totalCr ? (totalPts / totalCr) : 0, credits: totalCr };
}

function neededGpaForTarget({ currentCgpa, currentCredits, targetCgpa, nextCredits }){
  if (!currentCredits || currentCredits <= 0) return null;
  const totalCredits = currentCredits + nextCredits;
  const neededTotalPts = targetCgpa * totalCredits;
  const currentPts = currentCgpa * currentCredits;
  const neededPtsNext = neededTotalPts - currentPts;
  return neededPtsNext / nextCredits;
}

function downloadJson(filename, obj){
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
