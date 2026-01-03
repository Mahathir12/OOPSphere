const DB_NAME = 'oopsphere_notebook';
const DB_VER = 1;

function openDb(){
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('notebooks')){
        db.createObjectStore('notebooks', { keyPath:'id' });
      }
      if (!db.objectStoreNames.contains('pages')){
        const store = db.createObjectStore('pages', { keyPath:'id' });
        store.createIndex('byNotebook', 'notebookId', { unique:false });
        store.createIndex('bySection', 'sectionId', { unique:false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(storeName, mode, fn){
  const db = await openDb();
  return await new Promise((resolve, reject) => {
    const t = db.transaction(storeName, mode);
    const store = t.objectStore(storeName);
    const out = fn(store, t);
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
  });
}

export const NotebookStore = {
  async seedIfEmpty(){
    const nbs = await this.listNotebooks();
    if (nbs.length) return;
    const now = Date.now();
    const demo = {
      id: 'nb_demo',
      title: 'ECE 1st Year (Odd) — Demo',
      sections: [
        { id:'sec_lecture', title:'Lecture Notes' },
        { id:'sec_exam', title:'Exam Prep' },
        { id:'sec_formulas', title:'Formulas' }
      ],
      createdAt: now,
      updatedAt: now
    };
    await this.saveNotebook(demo);
    await this.savePage({
      id:'pg_demo_1',
      notebookId: demo.id,
      sectionId: 'sec_lecture',
      title: 'Kirchhoff Laws (Quick)',
      mode: 'rich',
      richHtml: '<h3>KCL</h3><p>Sum of currents entering a node equals sum leaving.</p><h3>KVL</h3><p>Sum of voltage drops around a loop is zero.</p><p><b>Tip:</b> mark polarities before writing equations.</p>',
      markdown: '### KCL\nSum of currents entering a node equals sum leaving.\n\n### KVL\nSum of voltage drops around a loop is zero.',
      tags: ['#Exam','#Important'],
      createdAt: now,
      updatedAt: now
    });
  },

  async listNotebooks(){
    return await tx('notebooks','readonly',(store) => new Promise((resolve,reject)=>{
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    }));
  },

  async getNotebook(id){
    return await tx('notebooks','readonly',(store)=> new Promise((resolve,reject)=>{
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    }));
  },

  async saveNotebook(nb){
    nb.updatedAt = Date.now();
    return await tx('notebooks','readwrite',(store)=>store.put(nb));
  },

  async deleteNotebook(id){
    const pages = await this.listPagesByNotebook(id);
    for (const p of pages) await this.deletePage(p.id);
    return await tx('notebooks','readwrite',(store)=>store.delete(id));
  },

  async listPagesByNotebook(notebookId){
    const db = await openDb();
    return await new Promise((resolve,reject)=>{
      const t = db.transaction('pages','readonly');
      const idx = t.objectStore('pages').index('byNotebook');
      const req = idx.getAll(notebookId);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async listPagesBySection(sectionId){
    const db = await openDb();
    return await new Promise((resolve,reject)=>{
      const t = db.transaction('pages','readonly');
      const idx = t.objectStore('pages').index('bySection');
      const req = idx.getAll(sectionId);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },

  async getPage(id){
    return await tx('pages','readonly',(store)=>new Promise((resolve,reject)=>{
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    }));
  },

  async savePage(page){
    page.updatedAt = Date.now();
    return await tx('pages','readwrite',(store)=>store.put(page));
  },

  async deletePage(id){
    return await tx('pages','readwrite',(store)=>store.delete(id));
  },

  async exportAll(){
    const notebooks = await this.listNotebooks();
    const db = await openDb();
    const pages = await new Promise((resolve,reject)=>{
      const t = db.transaction('pages','readonly');
      const req = t.objectStore('pages').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    return { version:1, exportedAt: new Date().toISOString(), notebooks, pages };
  },

  async importAll(blob){
    if (!blob?.notebooks || !blob?.pages) throw new Error('Invalid backup');
    // overwrite
    await tx('notebooks','readwrite',(store)=>store.clear());
    await tx('pages','readwrite',(store)=>store.clear());
    for (const nb of blob.notebooks) await this.saveNotebook(nb);
    for (const pg of blob.pages) await this.savePage(pg);
  }
};
