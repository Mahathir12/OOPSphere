import { el, escapeHtml } from '../modules/utils.js';

export const chatPage = {
  title: 'Group Chat',
  sub: 'Batch + subject rooms (Firebase) — demo preview on GitHub Pages',
  async render({ el: mount, auth }){
    const root = el(`
      <div class="split">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Rooms</div>
              <div class="muted">Batch & subject</div>
            </div>
            <span class="badge">${auth.mode === 'firebase' ? 'Firebase' : 'Demo'}</span>
          </div>
          <div class="card-b" id="rooms"></div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1" id="roomTitle">Select a room</div>
              <div class="muted" id="roomSub">Messages</div>
            </div>
          </div>
          <div class="card-b">
            <div id="msgs" style="max-height:420px;overflow:auto;"></div>
            <div style="height:10px"></div>
            <div class="row">
              <input class="input" id="msgIn" placeholder="Write a message..." />
              <button class="btn" id="sendBtn">Send</button>
            </div>
            <div class="muted" style="margin-top:10px;">
              In GitHub Pages demo mode, chat is simulated. Enable Firebase for real-time chat.
            </div>
          </div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const roomsEl = root.querySelector('#rooms');
    const msgsEl = root.querySelector('#msgs');
    const msgIn = root.querySelector('#msgIn');
    const sendBtn = root.querySelector('#sendBtn');
    const roomTitle = root.querySelector('#roomTitle');

    let currentRoom = null;
    let unsub = null;

    const demoRooms = [
      { id:'r_batch', title:'Batch Chat (Demo)', desc:'General batch discussion' },
      { id:'r_ct', title:'Circuit Theory', desc:'Solve numericals together' },
      { id:'r_ds', title:'Data Structures', desc:'Coding practice' }
    ];

    const rooms = auth.mode==='firebase' ? await loadRoomsFirebase(auth) : demoRooms;
    roomsEl.innerHTML = rooms.map(r => `
      <button class="btn ghost" data-room="${escapeHtml(r.id)}" style="width:100%;text-align:left;margin-bottom:8px;">
        <div><b>${escapeHtml(r.title || r.name || r.id)}</b></div>
        <div class="muted">${escapeHtml(r.desc || '')}</div>
      </button>
    `).join('');

    roomsEl.querySelectorAll('[data-room]').forEach(b => {
      b.addEventListener('click', async () => {
        const id = b.getAttribute('data-room');
        const r = rooms.find(x=>x.id===id);
        await openRoom(r);
      });
    });

    async function openRoom(r){
      currentRoom = r;
      roomTitle.textContent = r.title || r.name || r.id;
      msgsEl.innerHTML = '';
      if (unsub){ try{ unsub(); }catch{} unsub = null; }

      if (auth.mode === 'firebase'){
        if (!auth.user) return alert('Sign in to chat.');
        unsub = auth.fb.listenMessages(r.id, (rows) => {
          msgsEl.innerHTML = rows.map(m => `
            <div class="card" style="padding:10px;border-radius:14px;margin-bottom:8px;">
              <div style="display:flex;justify-content:space-between;gap:10px;">
                <div><b>${escapeHtml(m.userName || 'User')}</b> <span class="badge">${escapeHtml(m.userRole || '')}</span></div>
                <div class="muted">${m.createdAt?.toDate ? m.createdAt.toDate().toLocaleTimeString() : ''}</div>
              </div>
              <div style="margin-top:6px;">${escapeHtml(m.text || '')}</div>
            </div>
          `).join('');
          msgsEl.scrollTop = msgsEl.scrollHeight;
        });
      }else{
        msgsEl.innerHTML = `
          <div class="muted">Demo chat messages will appear here.</div>
          <div style="height:10px"></div>
          <div class="card" style="padding:10px;border-radius:14px;">
            <b>RUET Student</b> <span class="badge">STUDENT</span>
            <div style="margin-top:6px;">Anyone solved the Series-2 CT Q7?</div>
          </div>
        `;
      }
    }

    sendBtn.addEventListener('click', async () => {
      const text = msgIn.value.trim();
      if (!text) return;
      if (!currentRoom) return alert('Select a room first.');
      if (auth.mode !== 'firebase'){
        msgsEl.innerHTML += `
          <div style="height:8px"></div>
          <div class="card" style="padding:10px;border-radius:14px;">
            <b>You</b> <span class="badge">DEMO</span>
            <div style="margin-top:6px;">${escapeHtml(text)}</div>
          </div>
        `;
        msgIn.value='';
        msgsEl.scrollTop = msgsEl.scrollHeight;
        return;
      }
      if (!auth.user) return alert('Sign in to chat.');
      await auth.fb.sendMessage(currentRoom.id, {
        text,
        userId: auth.user.uid,
        userName: auth.user.displayName,
        userRole: auth.user.role
      });
      msgIn.value='';
    });
  }
};

async function loadRoomsFirebase(auth){
  try{
    const rooms = await auth.fb.listRooms();
    if (rooms.length) return rooms;
  }catch(e){
    console.warn(e);
  }
  // fallback if no rooms created yet
  return [
    { id:'batch_23', title:'Batch 23', desc:'General chat' },
    { id:'subject_ct', title:'Circuit Theory', desc:'Numericals & concepts' }
  ];
}
