import { el, escapeHtml } from '../modules/utils.js';
import { answerDemo } from '../modules/demo-ai.js';

export const aiPage = {
  title: 'AI (Demo)',
  sub: 'Offline AI preview (keyword-based) — connect real AI later',
  async render({ el: mount }){
    const root = el(`
      <div class="card">
        <div class="card-h">
          <div>
            <div class="h1">Ask AI</div>
            <div class="muted">Demo mode answers common RUET ECE topics</div>
          </div>
          <span class="badge">Demo</span>
        </div>
        <div class="card-b">
          <div class="row">
            <input class="input" id="q" placeholder="Ask something (e.g., Explain KCL with example)" />
            <button class="btn" id="askBtn">Ask</button>
          </div>
          <div style="height:12px"></div>
          <div class="card" style="padding:14px;border-radius:16px;" id="ans">
            <div class="muted">Try: “KVL”, “Fourier”, “Flip-flop”, “OOP polymorphism”, “Pointers”.</div>
          </div>
          <div class="muted" style="margin-top:12px;">
            Later: Settings → AI → connect OpenAI/LM Studio (not enabled in this demo build).
          </div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const q = root.querySelector('#q');
    const ans = root.querySelector('#ans');
    const ask = () => {
      const out = answerDemo(q.value);
      ans.innerHTML = `
        <div class="h2">${escapeHtml(out.title)}</div>
        <div class="muted" style="margin-top:10px;white-space:pre-wrap;">${escapeHtml(out.text)}</div>
      `;
    };
    root.querySelector('#askBtn').addEventListener('click', ask);
    q.addEventListener('keydown', (e) => { if (e.key==='Enter') ask(); });
  }
};
