import { el } from '../modules/utils.js';

export const foundersPage = {
  title: 'Founders',
  sub: 'About the team',
  async render({ el: mount }){
    const root = el(`
      <div class="grid cols-3">
        ${card('Mahathir Mohammad Mahi','Founder · Product & Engineering','Focus: RUET ECE student ecosystem, quiz & notebook design, platform direction.')}
        ${card('Moshiour Rahman','Co‑Founder · Engineering','Focus: platform features, data structures, and student experience polish.')}
        ${card('Md. Mobaseruzzaman Siam','Co‑Founder · Engineering','Focus: academic content, workflows, and expansion planning.')}
      </div>

      <div style="height:14px"></div>

      <div class="card">
        <div class="card-h">
          <div>
            <div class="h1">Vision</div>
            <div class="muted">Why OOPSphere exists</div>
          </div>
        </div>
        <div class="card-b">
          <div class="muted">
            OOPSphere is built to reduce academic friction for RUET ECE students: one place for series questions, quizzes, note‑taking, CGPA tracking, lab utilities, announcements, and community collaboration.
          </div>
        </div>
      </div>
    `);
    mount.appendChild(root);
  }
};

function card(name, role, desc){
  return `
    <div class="card">
      <div class="card-h">
        <div>
          <div class="h1">${name}</div>
          <div class="muted">${role}</div>
        </div>
      </div>
      <div class="card-b">
        <div class="muted">${desc}</div>
      </div>
    </div>
  `;
}
