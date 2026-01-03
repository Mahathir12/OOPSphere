import { el, escapeHtml } from '../modules/utils.js';

export const adminPage = {
  title: 'Teacher/Admin',
  sub: 'Role tools: announcements, user roles, rooms (Firebase)',
  async render({ el: mount, auth }){
    const root = el(`
      <div class="grid cols-2">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">What you can do</div>
              <div class="muted">Role-based permissions</div>
            </div>
          </div>
          <div class="card-b" id="perm"></div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Admin tools</div>
              <div class="muted">Firebase required for real enforcement</div>
            </div>
            <span class="badge">${auth.mode === 'firebase' ? 'Firebase' : 'Demo'}</span>
          </div>
          <div class="card-b" id="tools"></div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const role = auth.user?.role || 'guest';
    root.querySelector('#perm').innerHTML = `
      <div class="card" style="padding:12px;border-radius:16px;margin-bottom:10px;">
        <div><b>Student</b></div>
        <div class="muted" style="margin-top:6px;">View announcements · Use notebook · Quizzes · CGPA · Lab cover · Chat</div>
      </div>
      <div class="card" style="padding:12px;border-radius:16px;margin-bottom:10px;">
        <div><b>Teacher</b></div>
        <div class="muted" style="margin-top:6px;">Post course/lab announcements · Moderate chats · Add hub items (optional)</div>
      </div>
      <div class="card" style="padding:12px;border-radius:16px;">
        <div><b>Admin</b></div>
        <div class="muted" style="margin-top:6px;">All permissions · Emergency announcements · Manage users/roles · Manage rooms</div>
      </div>
    `;

    const tools = root.querySelector('#tools');
    if (!auth.user){
      tools.innerHTML = `<div class="muted">Sign in as Teacher/Admin to use these tools.</div>`;
      return;
    }
    if (!(auth.isTeacher() || auth.isAdmin())){
      tools.innerHTML = `<div class="muted">Only Teacher/Admin can access tools.</div>`;
      return;
    }

    tools.innerHTML = `
      <div class="card" style="padding:12px;border-radius:16px;margin-bottom:12px;">
        <div class="h2">Announcements</div>
        <div class="muted">Go to Announcements page to post and deliver to inbox.</div>
        <div style="height:8px"></div>
        <a class="btn" href="#/announcements">Open announcements</a>
      </div>

      <div class="card" style="padding:12px;border-radius:16px;margin-bottom:12px;">
        <div class="h2">User roles (Admin)</div>
        <div class="muted">Set role for a user UID. In production, prefer Admin SDK (server). This is a lightweight client tool for MVP.</div>
        <div style="height:10px"></div>
        <div class="row">
          <input class="input" id="uid" placeholder="User UID" />
          <select class="select" id="roleSel">
            <option value="student">student</option>
            <option value="teacher">teacher</option>
            <option value="admin">admin</option>
          </select>
        </div>
        <div style="height:10px"></div>
        <button class="btn" id="setRoleBtn" ${auth.isAdmin()?'':'disabled'}>Set role</button>
        <div class="muted" style="margin-top:8px;">Only Admin should use this.</div>
      </div>

      <div class="card" style="padding:12px;border-radius:16px;">
        <div class="h2">Chat rooms</div>
        <div class="muted">Create rooms (Firebase). Example IDs: batch_23, subject_ct</div>
        <div style="height:10px"></div>
        <div class="row">
          <input class="input" id="roomId" placeholder="Room ID" />
          <input class="input" id="roomTitle" placeholder="Room title" />
        </div>
        <div style="height:10px"></div>
        <button class="btn" id="createRoomBtn">Create room</button>
      </div>
    `;

    tools.querySelector('#setRoleBtn').addEventListener('click', async () => {
      if (!auth.isAdmin()) return alert('Admin only.');
      if (auth.mode !== 'firebase') return alert('Firebase required.');
      const uid = tools.querySelector('#uid').value.trim();
      const roleSel = tools.querySelector('#roleSel').value;
      if (!uid) return alert('UID required');
      await auth.fb.setProfileFields(uid, { role: roleSel });
      alert('Role updated (if Firestore rules allow).');
    });

    tools.querySelector('#createRoomBtn').addEventListener('click', async () => {
      if (auth.mode !== 'firebase') return alert('Firebase required.');
      const id = tools.querySelector('#roomId').value.trim();
      const title = tools.querySelector('#roomTitle').value.trim();
      if (!id || !title) return alert('Room ID and title required.');
      const { fsMod } = auth.fb;
      const db = fsMod.getFirestore ? fsMod.getFirestore() : null;
      // We didn't expose db in wrapper; easiest is to extend wrapper later.
      alert('Room creation requires Firebase wrapper extension. See docs/FIREBASE_ROOMS.md');
    });
  }
};
