import { fetchJson, el, escapeHtml } from '../modules/utils.js';

export const seriesPage = {
  title: 'Series & Quizzes',
  sub: 'Series questions + MCQ practice (offline demo data)',
  async render({ el: mount }){
    const subjects = await fetchJson('data/demo/subjects.json');
    const seriesIndex = await fetchJson('data/series/index.json');

    const root = el(`
      <div class="split">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Browse</div>
              <div class="muted">Choose year/term, subject, series</div>
            </div>
          </div>
          <div class="card-b">
            <label class="muted">Year/Term</label>
            <select class="select" id="yearSel"></select>
            <div style="height:10px"></div>

            <label class="muted">Subject</label>
            <select class="select" id="subSel"></select>
            <div style="height:10px"></div>

            <label class="muted">Series Set</label>
            <select class="select" id="serSel"></select>

            <div style="height:12px"></div>
            <button class="btn" id="openBtn">Open questions</button>
            <button class="btn ghost" id="quizBtn" style="margin-left:8px;">Start MCQ quiz</button>

            <div style="height:14px"></div>
            <div class="card" style="padding:12px;border-radius:16px;">
              <div class="h2">Progress</div>
              <div class="muted" id="progText">No attempts yet.</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1" id="rightTitle">Questions</div>
              <div class="muted" id="rightSub">Pick something on the left.</div>
            </div>
            <span class="badge">Demo</span>
          </div>
          <div class="card-b" id="rightBody">
            <div class="muted">Tip: In real use, you’ll replace demo JSON with RUET ECE series question banks.</div>
          </div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const yearSel = root.querySelector('#yearSel');
    const subSel = root.querySelector('#subSel');
    const serSel = root.querySelector('#serSel');
    const rightTitle = root.querySelector('#rightTitle');
    const rightSub = root.querySelector('#rightSub');
    const rightBody = root.querySelector('#rightBody');

    // populate years
    const years = [...new Set(subjects.map(s => s.yearTerm))];
    yearSel.innerHTML = years.map(y => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`).join('');

    function fillSubjects(){
      const y = yearSel.value;
      const subs = subjects.filter(s => s.yearTerm === y);
      subSel.innerHTML = subs.map(s => `<option value="${escapeHtml(s.code)}">${escapeHtml(s.code)} — ${escapeHtml(s.name)}</option>`).join('');
    }
    function fillSeries(){
      const code = subSel.value;
      const items = seriesIndex.filter(x => x.subjectCode === code);
      serSel.innerHTML = items.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(x.title)}</option>`).join('');
    }
    yearSel.addEventListener('change', () => { fillSubjects(); fillSeries(); });
    subSel.addEventListener('change', () => fillSeries());

    fillSubjects(); fillSeries();

    // progress
    const prog = JSON.parse(localStorage.getItem('oopsphere_quiz_progress') || '{}');
    const progText = root.querySelector('#progText');
    const attempts = Object.values(prog).reduce((a,b)=>a+(b.attempts||0),0);
    progText.textContent = attempts ? `${attempts} quiz attempts saved locally.` : 'No attempts yet.';

    root.querySelector('#openBtn').addEventListener('click', async () => {
      const id = serSel.value;
      const data = await fetchJson(`data/series/${id}.json`);
      rightTitle.textContent = data.title;
      rightSub.textContent = `${data.subjectCode} · ${data.yearTerm} · ${data.series}`;
      rightBody.innerHTML = data.questions.map((q,i)=>`
        <div class="card" style="padding:12px;border-radius:16px;margin-bottom:10px;">
          <div><b>Q${i+1}.</b> ${escapeHtml(q.q)}</div>
          ${q.note ? `<div class="muted" style="margin-top:6px;">${escapeHtml(q.note)}</div>` : ''}
        </div>
      `).join('');
    });

    root.querySelector('#quizBtn').addEventListener('click', async () => {
      const id = serSel.value;
      const bank = await fetchJson(`data/quizzes/${id}.json`);
      renderQuiz(bank);
    });

    function renderQuiz(bank){
      const total = bank.items.length;
      const pick = shuffle([...bank.items]).slice(0, Math.min(10, total));
      let idx = 0;
      let score = 0;

      const show = () => {
        const item = pick[idx];
        rightTitle.textContent = 'MCQ Quiz';
        rightSub.textContent = `${bank.subjectCode} · ${bank.seriesId} · ${idx+1}/${pick.length}`;
        rightBody.innerHTML = `
          <div class="card" style="padding:14px;border-radius:16px;">
            <div><b>Q${idx+1}.</b> ${escapeHtml(item.q)}</div>
            <div style="height:12px"></div>
            ${item.choices.map((c,i)=>`
              <button class="btn ghost choiceBtn" data-i="${i}" style="width:100%;text-align:left;margin-bottom:8px;">
                ${String.fromCharCode(65+i)}. ${escapeHtml(c)}
              </button>
            `).join('')}
            <div class="muted" style="margin-top:10px;">Score: <b>${score}</b></div>
          </div>
        `;

        rightBody.querySelectorAll('.choiceBtn').forEach(btn => {
          btn.addEventListener('click', () => {
            const i = Number(btn.getAttribute('data-i'));
            const correct = i === item.answer;
            if (correct) score++;
            btn.classList.add(correct ? 'ok' : 'bad');
            // show explanation
            const expl = document.createElement('div');
            expl.className = 'card';
            expl.style.padding = '12px';
            expl.style.borderRadius = '16px';
            expl.style.marginTop = '10px';
            expl.innerHTML = `
              <div><b>${correct ? '✅ Correct' : '❌ Incorrect'}</b></div>
              <div class="muted" style="margin-top:6px;">${escapeHtml(item.explain || 'No explanation')}</div>
              <div style="margin-top:10px;display:flex;gap:8px;">
                <button class="btn" id="nextBtn">${idx+1===pick.length ? 'Finish' : 'Next'}</button>
                <button class="btn ghost" id="quitBtn">Quit</button>
              </div>
            `;
            rightBody.appendChild(expl);

            expl.querySelector('#quitBtn').addEventListener('click', () => location.hash = '#/series');
            expl.querySelector('#nextBtn').addEventListener('click', () => {
              idx++;
              if (idx >= pick.length){
                saveProgress(bank.seriesId, score, pick.length);
                rightTitle.textContent = 'Quiz complete';
                rightSub.textContent = `${bank.subjectCode} · ${bank.seriesId}`;
                rightBody.innerHTML = `
                  <div class="card" style="padding:14px;border-radius:16px;">
                    <div class="h1">Your score: ${score}/${pick.length}</div>
                    <div class="muted" style="margin-top:6px;">Saved locally as a demo progress record.</div>
                    <div style="margin-top:12px;">
                      <a class="btn" href="#/series">Back</a>
                    </div>
                  </div>
                `;
              }else{
                show();
              }
            }, { once:true });
          }, { once:true });
        });
      };
      show();
    }

    function saveProgress(seriesId, score, total){
      const prog = JSON.parse(localStorage.getItem('oopsphere_quiz_progress') || '{}');
      const p = prog[seriesId] || { attempts: 0, best: 0 };
      p.attempts += 1;
      p.best = Math.max(p.best, Math.round((score/total)*100));
      prog[seriesId] = p;
      localStorage.setItem('oopsphere_quiz_progress', JSON.stringify(prog));
    }

    function shuffle(a){
      for (let i=a.length-1;i>0;i--){
        const j = Math.floor(Math.random()*(i+1));
        [a[i],a[j]]=[a[j],a[i]];
      }
      return a;
    }
  }
};
