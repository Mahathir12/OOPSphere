import { fetchJson, el, escapeHtml, fmtDate } from '../modules/utils.js';

const DEMO_KEY = 'oopsphere_demo_inbox_read';

export const announcementsPage = {
  title: 'Announcements',
  sub: 'Teacher/Admin posts delivered to student profile inbox',
  async render({ el: mount, auth }){
    const root = el(`
      <div class="grid cols-2">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Your inbox</div>
              <div class="muted">Unread + history</div>
            </div>
            <span class="badge">${auth.user?.role ? auth.user.role.toUpperCase() : 'GUEST'}</span>
          </div>
          <div class="card-b" id="inbox"></div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Post announcement</div>
              <div class="muted">Teacher/Admin only</div>
            </div>
            <span class="badge">Panel</span>
          </div>
          <div class="card-b" id="panel"></div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    await renderInbox();
    renderPanel();

    async function renderInbox(){
      const box = root.querySelector('#inbox');
      if (!auth.user){
        box.innerHTML = `<div class="muted">Sign in to view your profile inbox. (Demo sign-in works.)</div>`;
        return;
      }

      const items = await listInbox(auth);
      if (!items.length){
        box.innerHTML = `<div class="muted">No announcements yet.</div>`;
        return;
      }

      box.innerHTML = items.map(x => `
        <div class="card" style="padding:12px;border-radius:16px;margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;">
            <div>
              <div><b>${escapeHtml(x.title)}</b></div>
              <div class="muted" style="margin-top:6px;">
                ${escapeHtml(x.category || 'general')} · ${escapeHtml(x.priority || 'normal')} · ${escapeHtml(x.when)}
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              ${x.read ? '<span class="badge">Read</span>' : '<span class="badge p">Unread</span>'}
              <button class="btn ghost" data-open="${escapeHtml(x.id)}">Open</button>
              ${auth.mode==='firebase' ? `<button class="btn ghost" data-read="${escapeHtml(x.id)}">${x.read?'Mark unread':'Mark read'}</button>` : ''}
            </div>
          </div>
          <div class="muted" style="margin-top:10px;display:none" id="body_${escapeHtml(x.id)}"></div>
        </div>
      `).join('');

      box.querySelectorAll('[data-open]').forEach(b => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-open');
          const div = box.querySelector('#body_'+CSS.escape(id));
          if (!div) return;
          div.style.display = div.style.display === 'none' ? 'block' : 'none';
          const full = items.find(i=>i.id===id);
          div.innerHTML = escapeHtml(full.body || 'No body (demo)').replaceAll('\n','<br/>');
        });
      });

      box.querySelectorAll('[data-read]').forEach(b => {
        b.addEventListener('click', async () => {
          const id = b.getAttribute('data-read');
          const full = items.find(i=>i.id===id);
          await auth.fb.markInboxRead(auth.user.uid, id, !full.read);
          await renderInbox();
        });
      });
    }

    function renderPanel(){
      const panel = root.querySelector('#panel');
      if (!auth.user){
        panel.innerHTML = `<div class="muted">Sign in as Teacher/Admin to post announcements.</div>`;
        return;
      }
      if (!(auth.isTeacher() || auth.isAdmin())){
        panel.innerHTML = `<div class="muted">Only Teacher/Admin can post.</div>`;
        return;
      }

      panel.innerHTML = `
        <div class="row">
          <input class="input" id="title" placeholder="Title" />
          <select class="select" id="priority">
            <option value="normal">Normal</option>
            <option value="important">Important</option>
            <option value="emergency"${auth.isAdmin()?'':' disabled'}>Emergency (Admin)</option>
          </select>
        </div>
        <div style="height:10px"></div>

        <div class="row">
          <select class="select" id="category">
            <option value="department">Department</option>
            <option value="course">Course</option>
            <option value="lab">Lab</option>
            <option value="general">General</option>
          </select>
          <select class="select" id="targetType">
            <option value="all">All students</option>
            <option value="batch">Batch</option>
            <option value="role">Role</option>
            <option value="uid">Single user UID</option>
          </select>
          <input class="input" id="targetValue" placeholder="Value (e.g., 23 / student / uid...)" />
        </div>

        <div style="height:10px"></div>
        <textarea class="textarea" id="body" placeholder="Write announcement..."></textarea>
        <div style="height:10px"></div>
        <div class="row">
          <input class="input" id="attachment" placeholder="Attachment link (optional)" />
          <input class="input" id="expires" placeholder="Expiry date (optional, YYYY-MM-DD)" />
        </div>
        <div style="height:10px"></div>
        <button class="btn" id="postBtn">Post</button>

        <div class="muted" style="margin-top:10px;">
          In demo mode, posts are saved locally. In Firebase mode, posts are delivered into each student's inbox.
        </div>
      `;

      panel.querySelector('#postBtn').addEventListener('click', async () => {
        const title = panel.querySelector('#title').value.trim();
        const body = panel.querySelector('#body').value.trim();
        const category = panel.querySelector('#category').value;
        const priority = panel.querySelector('#priority').value;
        const targetType = panel.querySelector('#targetType').value;
        const targetValue = panel.querySelector('#targetValue').value.trim();
        const attachment = panel.querySelector('#attachment').value.trim();
        const expires = panel.querySelector('#expires').value.trim();

        if (!title || !body) return alert('Title and body required.');
        if (priority === 'emergency' && !auth.isAdmin()) return alert('Emergency is Admin only.');

        const payload = {
          title, body, category, priority,
          target: { type: targetType, value: targetValue || null },
          attachment: attachment || null,
          expiresAt: expires || null,
          createdAt: new Date().toISOString(),
          createdBy: { uid: auth.user.uid, name: auth.user.displayName, role: auth.user.role }
        };

        if (auth.mode === 'firebase'){
          await auth.fb.addAnnouncement(payload);
          alert('Posted & delivered!');
        }else{
          const arr = JSON.parse(localStorage.getItem('oopsphere_demo_posts') || '[]');
          arr.unshift(payload);
          localStorage.setItem('oopsphere_demo_posts', JSON.stringify(arr));
          alert('Posted locally (demo).');
        }
        await renderInbox();
      });
    }
  }
};

async function listInbox(auth){
  if (auth.mode === 'firebase' && auth.user?.uid){
    // We store 'body' in announcements collection but inbox doc doesn't include it in our MVP.
    // For demo UI we show body as placeholder.
    const rows = await auth.fb.listInbox(auth.user.uid, 50);
    return rows.map(r => ({
      id: r.id,
      title: r.title || 'Announcement',
      category: r.category || 'general',
      priority: r.priority || 'normal',
      when: '(delivered)',
      read: !!r.read,
      body: 'Open the announcement in future version (or extend to hydrate from /announcements).'
    }));
  }

  // demo: combine bundled demo.json + locally posted demo posts
  const batch = String(auth.user?.batch || '23');
  const readMap = JSON.parse(localStorage.getItem(DEMO_KEY) || '{}');
  const bundled = await fetchJson('data/announcements/demo.json');
  const localPosts = JSON.parse(localStorage.getItem('oopsphere_demo_posts') || '[]');

  const all = [...localPosts, ...bundled].filter(a =>
    a.target.type === 'all' ||
    (a.target.type==='batch' && String(a.target.value)===batch) ||
    (a.target.type==='role' && String(a.target.value)===String(auth.user.role))
  );

  return all.map((a, idx) => ({
    id: a.id || ('demo_'+idx),
    title: a.title,
    body: a.body,
    category: a.category,
    priority: a.priority,
    when: fmtDate(a.createdAt),
    read: !!readMap[a.id || ('demo_'+idx)]
  }));
}
