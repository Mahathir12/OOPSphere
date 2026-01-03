import { firebaseConfig, firebaseEnabled } from '../firebase-config.js';
import { DemoProfiles } from './demo-profiles.js';

export class Auth{
  constructor({ userLabelEl, roleDotEl, modePillEl, authBtnEl }){
    this.userLabelEl = userLabelEl;
    this.roleDotEl = roleDotEl;
    this.modePillEl = modePillEl;
    this.authBtnEl = authBtnEl;

    this.mode = 'demo';
    this.user = null; // {uid, displayName, email, role, batch}
    this.fb = null;   // firebase handles if enabled
  }

  async init(){
    if (firebaseEnabled()){
      try{
        this.fb = await this.#initFirebase();
        this.mode = 'firebase';
        if (this.modePillEl) this.modePillEl.textContent = 'Firebase mode';
        await this.#bindFirebaseAuth();
      }catch(e){
        console.warn('Firebase init failed; falling back to demo.', e);
        this.mode = 'demo';
        if (this.modePillEl) this.modePillEl.textContent = 'Demo mode (Firebase init failed)';
      }
    }else{
      if (this.modePillEl) this.modePillEl.textContent = 'Demo mode';
    }

    this.authBtnEl.addEventListener('click', () => {
      if (this.user){
        this.signOut();
      }else{
        this.signIn();
      }
    });

    // Restore demo session
    if (this.mode === 'demo'){
      const saved = localStorage.getItem('oopsphere_demo_user');
      if (saved){
        try{ this.user = JSON.parse(saved); }catch{}
      }
      this.#syncUI();
    }
  }

  isStudent(){ return this.user?.role === 'student'; }
  isTeacher(){ return this.user?.role === 'teacher'; }
  isAdmin(){ return this.user?.role === 'admin'; }

  async signIn(){
    if (this.mode === 'firebase'){
      await this.#firebaseSignInModal();
      return;
    }
    await this.#demoSignInModal();
  }

  async signOut(){
    if (this.mode === 'firebase' && this.fb?.signOut){
      await this.fb.signOut();
      return;
    }
    this.user = null;
    localStorage.removeItem('oopsphere_demo_user');
    this.#syncUI();
  }

  async ensureProfile(){
    // In firebase mode, ensures profile document exists with role/batch
    if (this.mode !== 'firebase' || !this.user?.uid) return;
    await this.fb.ensureProfile(this.user.uid, {
      displayName: this.user.displayName,
      email: this.user.email,
      role: this.user.role || 'student',
      batch: this.user.batch || '23'
    });
  }

  async #initFirebase(){
    const appMod = await import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js');
    const authMod = await import('https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js');
    const fsMod = await import('https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js');

    const app = appMod.initializeApp(firebaseConfig);
    const auth = authMod.getAuth(app);
    const db = fsMod.getFirestore(app);

    const ensureProfile = async (uid, profile) => {
      const ref = fsMod.doc(db, 'profiles', uid);
      const snap = await fsMod.getDoc(ref);
      if (!snap.exists()){
        await fsMod.setDoc(ref, { ...profile, createdAt: fsMod.serverTimestamp() });
      }
    };

    const getProfile = async (uid) => {
      const ref = fsMod.doc(db, 'profiles', uid);
      const snap = await fsMod.getDoc(ref);
      return snap.exists() ? snap.data() : null;
    };

    const setProfileFields = async (uid, fields) => {
      const ref = fsMod.doc(db, 'profiles', uid);
      await fsMod.setDoc(ref, { ...fields, updatedAt: fsMod.serverTimestamp() }, { merge:true });
    };

    const addAnnouncement = async (payload) => {
      // payload: {title, body, category, priority, target:{type, value}, createdBy:{uid,name,role}}
      const aRef = fsMod.collection(db, 'announcements');
      const docRef = await fsMod.addDoc(aRef, { ...payload, createdAt: fsMod.serverTimestamp() });

      // fan-out delivery into inboxes (simple approach for MVP)
      // target can be: all | batch | role | uid
      const type = payload?.target?.type || 'all';
      const value = payload?.target?.value || null;

      const profilesCol = fsMod.collection(db, 'profiles');
      let q = profilesCol;

      if (type === 'batch'){
        q = fsMod.query(profilesCol, fsMod.where('batch','==', String(value)));
      }else if (type === 'role'){
        q = fsMod.query(profilesCol, fsMod.where('role','==', String(value)));
      }else if (type === 'uid'){
        q = fsMod.query(profilesCol, fsMod.where('__name__','==', String(value)));
      }

      const snaps = await fsMod.getDocs(q);
      const writes = [];
      snaps.forEach(s => {
        const inboxRef = fsMod.collection(db, 'profiles', s.id, 'inbox');
        writes.push(fsMod.addDoc(inboxRef, {
          announcementId: docRef.id,
          title: payload.title,
          category: payload.category,
          priority: payload.priority,
          createdAt: fsMod.serverTimestamp(),
          read: false
        }));
      });
      await Promise.all(writes);
      return docRef.id;
    };

    const listInbox = async (uid, limit=50) => {
      const inboxRef = fsMod.collection(db, 'profiles', uid, 'inbox');
      const q = fsMod.query(inboxRef, fsMod.orderBy('createdAt','desc'), fsMod.limit(limit));
      const snaps = await fsMod.getDocs(q);
      return snaps.docs.map(d => ({ id:d.id, ...d.data() }));
    };

    const markInboxRead = async (uid, inboxId, read=true) => {
      const ref = fsMod.doc(db, 'profiles', uid, 'inbox', inboxId);
      await fsMod.setDoc(ref, { read }, { merge:true });
    };

    const listRooms = async () => {
      const ref = fsMod.collection(db, 'chatRooms');
      const snaps = await fsMod.getDocs(ref);
      return snaps.docs.map(d => ({ id:d.id, ...d.data() }));
    };

    const sendMessage = async (roomId, msg) => {
      const ref = fsMod.collection(db, 'chatRooms', roomId, 'messages');
      await fsMod.addDoc(ref, { ...msg, createdAt: fsMod.serverTimestamp() });
    };

    const listenMessages = (roomId, cb) => {
      const ref = fsMod.collection(db, 'chatRooms', roomId, 'messages');
      const q = fsMod.query(ref, fsMod.orderBy('createdAt','asc'), fsMod.limit(200));
      return fsMod.onSnapshot(q, (snaps) => {
        cb(snaps.docs.map(d => ({ id:d.id, ...d.data() })));
      });
    };

    const signOut = () => authMod.signOut(auth);

    return {
      authMod, fsMod, auth,
      getProfile, ensureProfile, setProfileFields,
      addAnnouncement, listInbox, markInboxRead,
      listRooms, sendMessage, listenMessages,
      signOut,
    };
  }

  async #bindFirebaseAuth(){
    const { authMod, auth } = this.fb;
    authMod.onAuthStateChanged(auth, async (u) => {
      if (!u){
        this.user = null;
        this.#syncUI();
        return;
      }
      const profile = await this.fb.getProfile(u.uid);
      this.user = {
        uid: u.uid,
        email: u.email || '',
        displayName: u.displayName || (u.email ? u.email.split('@')[0] : 'User'),
        role: profile?.role || 'student',
        batch: profile?.batch || '23'
      };
      await this.ensureProfile();
      this.#syncUI();
    });
  }

  async #firebaseSignInModal(){
    const { authMod, auth } = this.fb;
    // Simple modal using prompt to keep project dependency-free.
    const email = prompt('Email:');
    if (!email) return;
    const pass = prompt('Password:');
    if (!pass) return;

    try{
      await authMod.signInWithEmailAndPassword(auth, email, pass);
    }catch(e){
      const create = confirm('Account not found or wrong password. Create a new account?');
      if (!create) return;
      const cred = await authMod.createUserWithEmailAndPassword(auth, email, pass);
      // ask role + batch for first-time
      const role = (prompt('Role (student/teacher/admin):', 'student') || 'student').toLowerCase();
      const batch = prompt('Batch (20-24):', '23') || '23';
      this.user = {
        uid: cred.user.uid,
        email,
        displayName: email.split('@')[0],
        role: ['student','teacher','admin'].includes(role) ? role : 'student',
        batch
      };
      await this.ensureProfile();
      this.#syncUI();
    }
  }

  async #demoSignInModal(){
    const choice = prompt(
      'Demo sign-in\nType: student / teacher / admin\n(You can change later in Settings)',
      'student'
    );
    const role = (choice || 'student').toLowerCase();
    const batch = prompt('Batch (20-24):', '23') || '23';
    const profile = DemoProfiles.make(role, batch);
    this.user = profile;
    localStorage.setItem('oopsphere_demo_user', JSON.stringify(profile));
    this.#syncUI();
  }

  #syncUI(){
    const u = this.user;
    if (!u){
      if (this.userLabelEl) this.userLabelEl.textContent = 'Guest';
      this.authBtnEl.textContent = 'Sign in';
      if (this.roleDotEl) this.roleDotEl.style.background = 'var(--a2)';
      window.dispatchEvent(new CustomEvent('oopsphere-auth-changed', { detail: { user: null } }));
      return;
    }
    if (this.userLabelEl) this.userLabelEl.textContent = `${u.displayName} · ${u.role.toUpperCase()} · Batch ${u.batch}`;
    this.authBtnEl.textContent = 'Sign out';

    const roleColor = u.role === 'admin' ? 'var(--danger)' : (u.role === 'teacher' ? 'var(--a4)' : 'var(--a2)');
    if (this.roleDotEl) this.roleDotEl.style.background = roleColor;
    if (this.roleDotEl) this.roleDotEl.style.boxShadow = u.role === 'admin'
      ? '0 0 0 3px rgba(239,68,68,.18)'
      : (u.role === 'teacher' ? '0 0 0 3px rgba(245,158,11,.18)' : '0 0 0 3px rgba(6,182,212,.18)');

    window.dispatchEvent(new CustomEvent('oopsphere-auth-changed', { detail: { user: this.user } }));
  }
}
