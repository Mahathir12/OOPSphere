import { el } from '../modules/utils.js';

export const settingsPage = {
  title: 'Settings',
  sub: 'Theme, demo role, profile, and future integrations',
  async render({ el: mount, auth }){
    const root = el(`
      <div class="grid cols-2">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Profile</div>
              <div class="muted">Role + batch</div>
            </div>
            <span class="badge">${auth.mode}</span>
          </div>
          <div class="card-b" id="profile"></div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">AI</div>
              <div class="muted">Demo now, connect later</div>
            </div>
          </div>
          <div class="card-b">
            <div class="card" style="padding:12px;border-radius:16px;">
              <div class="h2">Current mode: Demo AI</div>
              <div class="muted" style="margin-top:6px;">
                The AI page uses offline answers so the project works on GitHub Pages without keys.
                Later you can connect OpenAI or LM Studio by replacing the demo module.
              </div>
            </div>
            <div style="height:12px"></div>
            <div class="card" style="padding:12px;border-radius:16px;">
              <div class="h2">Logo files</div>
              <div class="muted" style="margin-top:6px;">
                Replace icons in <span class="kbd">assets/icons/</span>. See <span class="kbd">docs/LOGO_GUIDE.md</span>.
              </div>
            </div>
          </div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const prof = root.querySelector('#profile');
    if (!auth.user){
      prof.innerHTML = `<div class="muted">You are not signed in.</div>`;
      return;
    }

    prof.innerHTML = `
      <div class="card" style="padding:12px;border-radius:16px;margin-bottom:12px;">
        <div><b>Name:</b> ${auth.user.displayName}</div>
        <div class="muted" style="margin-top:6px;"><b>Email:</b> ${auth.user.email}</div>
        <div class="muted" style="margin-top:6px;"><b>Role:</b> ${auth.user.role}</div>
        <div class="muted" style="margin-top:6px;"><b>Batch:</b> ${auth.user.batch}</div>
      </div>

      <div class="card" style="padding:12px;border-radius:16px;">
        <div class="h2">Update</div>
        <div class="muted">In demo mode you can change role locally.</div>
        <div style="height:10px"></div>
        <div class="row">
          <select class="select" id="role">
            <option value="student">student</option>
            <option value="teacher">teacher</option>
            <option value="admin">admin</option>
          </select>
          <input class="input" id="batch" placeholder="Batch (20-24)" />
        </div>
        <div style="height:10px"></div>
        <button class="btn" id="saveBtn">Save</button>
      </div>
    `;

    prof.querySelector('#role').value = auth.user.role;
    prof.querySelector('#batch').value = auth.user.batch;

    prof.querySelector('#saveBtn').addEventListener('click', async () => {
      const role = prof.querySelector('#role').value;
      const batch = prof.querySelector('#batch').value.trim() || auth.user.batch;

      if (auth.mode === 'firebase'){
        await auth.fb.setProfileFields(auth.user.uid, { role, batch });
        alert('Saved to Firestore (if rules allow). Re-login to refresh role in UI.');
      }else{
        auth.user.role = role;
        auth.user.batch = batch;
        localStorage.setItem('oopsphere_demo_user', JSON.stringify(auth.user));
        alert('Saved locally. Refreshing...');
        location.reload();
      }
    });
  }
};
