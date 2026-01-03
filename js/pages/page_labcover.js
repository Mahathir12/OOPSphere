import { el, escapeHtml } from '../modules/utils.js';

const KEY = 'oopsphere_lab_profile';

export const labCoverPage = {
  title: 'Lab Cover Generator',
  sub: 'Classic RUET-style lab report cover (PDF)',
  async render({ el: mount }){
    const saved = load();

    const root = el(`
      <div class="grid cols-2">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Cover details</div>
              <div class="muted">Save profile for faster generation</div>
            </div>
            <span class="badge">Classic</span>
          </div>
          <div class="card-b">
            <div class="row">
              <input class="input" id="name" placeholder="Student name" />
              <input class="input" id="roll" placeholder="Roll" />
            </div>
            <div style="height:10px"></div>
            <div class="row">
              <input class="input" id="reg" placeholder="Registration (optional)" />
              <input class="input" id="batch" placeholder="Batch/Session (20-24)" />
            </div>
            <div style="height:10px"></div>

            <div class="row">
              <input class="input" id="courseCode" placeholder="Course code (e.g., ECE 2102)" />
              <input class="input" id="courseTitle" placeholder="Course title" />
            </div>
            <div style="height:10px"></div>

            <div class="row">
              <input class="input" id="expNo" placeholder="Experiment no." />
              <input class="input" id="expTitle" placeholder="Experiment title" />
            </div>
            <div style="height:10px"></div>

            <div class="row">
              <input class="input" id="teacher" placeholder="Teacher name" />
              <input class="input" id="teacherDes" placeholder="Designation" />
            </div>
            <div style="height:10px"></div>

            <div class="row">
              <input class="input" id="labName" placeholder="Lab name (e.g., Electronics Lab)" />
              <input class="input" id="date" placeholder="Submission date (YYYY-MM-DD)" />
            </div>

            <div style="height:12px"></div>
            <div class="row">
              <button class="btn ghost" id="saveBtn">Save profile</button>
              <button class="btn" id="genBtn">Generate PDF</button>
            </div>
            <div class="muted" style="margin-top:10px;">
              Note: PDF generation uses jsPDF CDN. Works on GitHub Pages.
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Preview</div>
              <div class="muted">What will be generated</div>
            </div>
          </div>
          <div class="card-b">
            <div class="card" style="padding:14px;border-radius:16px;" id="preview"></div>
          </div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const fields = ['name','roll','reg','batch','courseCode','courseTitle','expNo','expTitle','teacher','teacherDes','labName','date'];
    for (const f of fields){
      const inp = root.querySelector('#'+f);
      inp.value = saved[f] || (f==='batch'?'23':'');
      inp.addEventListener('input', () => renderPreview());
    }

    root.querySelector('#saveBtn').addEventListener('click', () => {
      const data = collect();
      localStorage.setItem(KEY, JSON.stringify(data));
      alert('Saved!');
    });

    root.querySelector('#genBtn').addEventListener('click', () => generatePdf(collect()));

    function collect(){
      const data = {};
      for (const f of fields) data[f] = root.querySelector('#'+f).value.trim();
      data.department = 'Electrical & Computer Engineering (ECE)';
      data.university = 'Rajshahi University of Engineering & Technology (RUET)';
      return data;
    }

    function renderPreview(){
      const d = collect();
      root.querySelector('#preview').innerHTML = `
        <div style="text-align:center;">
          <div class="h2">${escapeHtml(d.university)}</div>
          <div class="muted">${escapeHtml(d.department)}</div>
          <div style="height:12px"></div>
          <div class="h1">LAB REPORT</div>
        </div>
        <div style="height:14px"></div>
        <div class="muted">
          <b>Course:</b> ${escapeHtml(d.courseCode)} — ${escapeHtml(d.courseTitle)}<br/>
          <b>Experiment:</b> ${escapeHtml(d.expNo)} — ${escapeHtml(d.expTitle)}<br/>
          <b>Lab:</b> ${escapeHtml(d.labName)}<br/>
          <b>Submission date:</b> ${escapeHtml(d.date)}
        </div>
        <div style="height:14px"></div>
        <div class="grid cols-2">
          <div class="card" style="padding:12px;border-radius:14px;">
            <b>Submitted by</b><br/>
            <span class="muted">${escapeHtml(d.name)}<br/>Roll: ${escapeHtml(d.roll)}<br/>Reg: ${escapeHtml(d.reg||'—')}<br/>Batch: ${escapeHtml(d.batch)}</span>
          </div>
          <div class="card" style="padding:12px;border-radius:14px;">
            <b>Submitted to</b><br/>
            <span class="muted">${escapeHtml(d.teacher)}<br/>${escapeHtml(d.teacherDes)}<br/>Dept. of ECE, RUET</span>
          </div>
        </div>
      `;
    }
    renderPreview();
  }
};

function load(){
  try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch{ return {}; }
}

async function generatePdf(d){
  if (!window.jspdf?.jsPDF){
    alert('jsPDF not loaded yet. Please refresh and try again.');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit:'pt', format:'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Border
  doc.setLineWidth(1);
  doc.rect(40, 40, w-80, h-80);

  // Title block
  doc.setFont('times','bold');
  doc.setFontSize(16);
  doc.text(d.university, w/2, 90, { align:'center' });
  doc.setFont('times','normal');
  doc.setFontSize(12);
  doc.text(d.department, w/2, 112, { align:'center' });

  doc.setFont('times','bold');
  doc.setFontSize(20);
  doc.text('LAB REPORT', w/2, 160, { align:'center' });

  // Details
  doc.setFont('times','normal');
  doc.setFontSize(12);

  const leftX = 80;
  let y = 210;
  const line = (label, value) => {
    doc.setFont('times','bold'); doc.text(label, leftX, y);
    doc.setFont('times','normal'); doc.text(value || '—', leftX+120, y);
    y += 22;
  };

  line('Course Code:', d.courseCode);
  line('Course Title:', d.courseTitle);
  line('Experiment No:', d.expNo);
  line('Experiment Title:', d.expTitle);
  line('Lab Name:', d.labName);
  line('Submission Date:', d.date);

  // Submitted by / to boxes
  y += 14;
  const boxW = (w-160)/2;
  const boxH = 150;
  const boxY = y;
  doc.rect(80, boxY, boxW, boxH);
  doc.rect(80+boxW, boxY, boxW, boxH);

  doc.setFont('times','bold');
  doc.text('Submitted by', 80+12, boxY+24);
  doc.setFont('times','normal');
  doc.text(`Name: ${d.name||'—'}`, 80+12, boxY+48);
  doc.text(`Roll: ${d.roll||'—'}`, 80+12, boxY+70);
  doc.text(`Reg: ${d.reg||'—'}`, 80+12, boxY+92);
  doc.text(`Batch/Session: ${d.batch||'—'}`, 80+12, boxY+114);

  doc.setFont('times','bold');
  doc.text('Submitted to', 80+boxW+12, boxY+24);
  doc.setFont('times','normal');
  doc.text(`${d.teacher||'—'}`, 80+boxW+12, boxY+48);
  doc.text(`${d.teacherDes||'—'}`, 80+boxW+12, boxY+70);
  doc.text('Dept. of ECE, RUET', 80+boxW+12, boxY+92);

  // Footer
  doc.setFont('times','italic');
  doc.setFontSize(10);
  doc.text('Generated by OOPSphere', w/2, h-60, { align:'center' });

  doc.save(`Lab_Cover_${(d.courseCode||'ECE')}_${(d.expNo||'Exp')}.pdf`);
}
