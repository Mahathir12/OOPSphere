import { el, escapeHtml } from '../modules/utils.js';
import { NotebookStore } from '../modules/notebook-store.js';

export const notebookPage = {
  title: 'Notebook',
  sub: 'OneNote-style notes (Notebooks → Sections → Pages) with export/import',
  async render({ el: mount }){
    await NotebookStore.seedIfEmpty();

    const root = el(`
      <div class="split">
        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1">Notebooks</div>
              <div class="muted">Sections & pages</div>
            </div>
            <button class="btn ghost" id="newNbBtn">+ Notebook</button>
          </div>
          <div class="card-b">
            <div class="input" style="display:flex;gap:10px;align-items:center;">
              <input id="search" placeholder="Search pages / tags..." style="flex:1;background:transparent;border:none;outline:none;color:inherit;" />
              <span class="kbd">Ctrl+K</span>
            </div>
            <div style="height:12px"></div>

            <div id="tree"></div>

            <div style="height:12px"></div>
            <div class="grid cols-2">
              <button class="btn ghost" id="exportBtn">Export</button>
              <button class="btn ghost" id="importBtn">Import</button>
            </div>
            <input type="file" id="importFile" accept="application/json" style="display:none" />
          </div>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <div class="h1" id="pageTitle">No page selected</div>
              <div class="muted" id="pageMeta">Create a page to start taking notes.</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <button class="btn ghost" id="tmplBtn">Templates</button>
              <button class="btn danger" id="delBtn" disabled>Delete</button>
            </div>
          </div>
          <div class="card-b" id="editorWrap">
            <div class="muted">Select a page from the left.</div>
          </div>
        </div>
      </div>
    `);
    mount.appendChild(root);

    const treeEl = root.querySelector('#tree');
    const searchEl = root.querySelector('#search');
    const pageTitleEl = root.querySelector('#pageTitle');
    const pageMetaEl = root.querySelector('#pageMeta');
    const editorWrap = root.querySelector('#editorWrap');
    const delBtn = root.querySelector('#delBtn');

    let state = { notebooks: [], pagesBySection: new Map(), currentPageId: null };

    async function refresh(){
      state.notebooks = await NotebookStore.listNotebooks();
      state.pagesBySection = new Map();
      for (const nb of state.notebooks){
        for (const sec of nb.sections || []){
          const pages = await NotebookStore.listPagesBySection(sec.id);
          state.pagesBySection.set(sec.id, pages.sort((a,b)=> (b.updatedAt||0)-(a.updatedAt||0)));
        }
      }
      renderTree();
      if (state.currentPageId){
        const pg = await NotebookStore.getPage(state.currentPageId);
        if (pg) await openPage(pg.id);
      }
    }

    function renderTree(){
      const q = (searchEl.value || '').toLowerCase().trim();
      treeEl.innerHTML = '';
      for (const nb of state.notebooks){
        const nbBox = document.createElement('div');
        nbBox.className = 'card';
        nbBox.style.padding = '12px';
        nbBox.style.borderRadius = '16px';
        nbBox.style.marginBottom = '10px';

        nbBox.innerHTML = `
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;">
            <div>
              <div><b>${escapeHtml(nb.title)}</b></div>
              <div class="muted" style="margin-top:3px;">${(nb.sections||[]).length} sections</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="btn ghost" data-act="addSec">+ Section</button>
              <button class="btn ghost" data-act="renameNb">Rename</button>
              <button class="btn danger" data-act="delNb">Delete</button>
            </div>
          </div>
          <div style="height:10px"></div>
          <div data-sec-list></div>
        `;

        const secList = nbBox.querySelector('[data-sec-list]');
        for (const sec of (nb.sections||[])){
          const pages = state.pagesBySection.get(sec.id) || [];
          const filtered = !q ? pages : pages.filter(p =>
            (p.title||'').toLowerCase().includes(q) ||
            (p.tags||[]).some(t => t.toLowerCase().includes(q)) ||
            (p.markdown||'').toLowerCase().includes(q) ||
            (p.richHtml||'').toLowerCase().includes(q)
          );

          const secBox = document.createElement('div');
          secBox.className = 'card';
          secBox.style.padding = '10px';
          secBox.style.borderRadius = '14px';
          secBox.style.marginBottom = '8px';

          secBox.innerHTML = `
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
              <div><b>${escapeHtml(sec.title)}</b> <span class="badge">${filtered.length}</span></div>
              <div style="display:flex;gap:6px;">
                <button class="btn ghost" data-act="addPg">+ Page</button>
                <button class="btn ghost" data-act="renameSec">Rename</button>
                <button class="btn danger" data-act="delSec">Delete</button>
              </div>
            </div>
            <div style="height:8px"></div>
            <div data-pg-list></div>
          `;

          const pgList = secBox.querySelector('[data-pg-list]');
          if (!filtered.length){
            const m = document.createElement('div');
            m.className = 'muted';
            m.textContent = q ? 'No match.' : 'No pages yet.';
            pgList.appendChild(m);
          }else{
            for (const pg of filtered){
              const btn = document.createElement('button');
              btn.className = 'btn ghost';
              btn.style.width = '100%';
              btn.style.textAlign = 'left';
              btn.style.marginBottom = '6px';
              btn.textContent = pg.title || 'Untitled';
              if (pg.id === state.currentPageId) btn.style.borderColor = 'rgba(124,58,237,.35)';
              btn.addEventListener('click', () => openPage(pg.id));
              pgList.appendChild(btn);
            }
          }

          // section actions
          secBox.querySelector('[data-act="addPg"]').addEventListener('click', async () => {
            const title = prompt('Page title:', 'New page');
            if (!title) return;
            const id = 'pg_' + Math.random().toString(16).slice(2);
            await NotebookStore.savePage({
              id,
              notebookId: nb.id,
              sectionId: sec.id,
              title,
              mode: 'rich',
              richHtml: `<p>Start writing...</p>`,
              markdown: `# ${title}\n\nStart writing...`,
              tags: [],
              createdAt: Date.now(),
              updatedAt: Date.now()
            });
            state.currentPageId = id;
            await refresh();
            await openPage(id);
          });

          secBox.querySelector('[data-act="renameSec"]').addEventListener('click', async () => {
            const t = prompt('Section name:', sec.title);
            if (!t) return;
            sec.title = t;
            await NotebookStore.saveNotebook(nb);
            await refresh();
          });

          secBox.querySelector('[data-act="delSec"]').addEventListener('click', async () => {
            if (!confirm('Delete this section and all its pages?')) return;
            // delete pages
            const pages = await NotebookStore.listPagesBySection(sec.id);
            for (const p of pages) await NotebookStore.deletePage(p.id);
            nb.sections = (nb.sections||[]).filter(s => s.id !== sec.id);
            await NotebookStore.saveNotebook(nb);
            if (pages.some(p=>p.id===state.currentPageId)) state.currentPageId = null;
            await refresh();
            renderEditorEmpty();
          });

          secList.appendChild(secBox);
        }

        // notebook actions
        nbBox.querySelector('[data-act="addSec"]').addEventListener('click', async () => {
          const t = prompt('Section name:', 'New section');
          if (!t) return;
          nb.sections = nb.sections || [];
          nb.sections.push({ id: 'sec_' + Math.random().toString(16).slice(2), title: t });
          await NotebookStore.saveNotebook(nb);
          await refresh();
        });

        nbBox.querySelector('[data-act="renameNb"]').addEventListener('click', async () => {
          const t = prompt('Notebook name:', nb.title);
          if (!t) return;
          nb.title = t;
          await NotebookStore.saveNotebook(nb);
          await refresh();
        });

        nbBox.querySelector('[data-act="delNb"]').addEventListener('click', async () => {
          if (!confirm('Delete notebook and all its pages?')) return;
          await NotebookStore.deleteNotebook(nb.id);
          if (state.currentPageId) state.currentPageId = null;
          await refresh();
          renderEditorEmpty();
        });

        treeEl.appendChild(nbBox);
      }
    }

    function renderEditorEmpty(){
      pageTitleEl.textContent = 'No page selected';
      pageMetaEl.textContent = 'Create a page to start taking notes.';
      editorWrap.innerHTML = '<div class="muted">Select a page from the left.</div>';
      delBtn.disabled = true;
    }

    async function openPage(id){
      const pg = await NotebookStore.getPage(id);
      if (!pg) return;
      state.currentPageId = id;
      delBtn.disabled = false;

      pageTitleEl.textContent = pg.title || 'Untitled';
      pageMetaEl.textContent = `Mode: ${pg.mode} · Updated: ${new Date(pg.updatedAt||Date.now()).toLocaleString()} · Tags: ${(pg.tags||[]).join(' ') || '—'}`;

      editorWrap.innerHTML = `
        <div class="row">
          <input class="input" id="titleIn" value="${escapeHtml(pg.title||'')}" placeholder="Page title" />
          <input class="input" id="tagsIn" value="${escapeHtml((pg.tags||[]).join(' '))}" placeholder="#tags (space separated)" />
        </div>
        <div style="height:10px"></div>

        <div class="row">
          <button class="btn ghost" id="modeRich">Rich</button>
          <button class="btn ghost" id="modeMd">Markdown</button>
          <button class="btn" id="saveBtn">Save</button>
          <button class="btn ghost" id="exportPgBtn">Export page</button>
        </div>

        <div style="height:12px"></div>

        <div id="editorArea"></div>

        <div style="height:12px"></div>
        <div class="card" style="padding:12px;border-radius:16px;">
          <div class="h2">Quick tools</div>
          <div class="muted" style="margin-top:6px;">
            • Use templates (Lecture / Viva / Lab draft / Problem-solution) to write faster.<br/>
            • You can export/import the whole notebook for backup.
          </div>
        </div>
      `;

      const editorArea = editorWrap.querySelector('#editorArea');
      const titleIn = editorWrap.querySelector('#titleIn');
      const tagsIn = editorWrap.querySelector('#tagsIn');

      const renderEditor = () => {
        if (pg.mode === 'rich'){
          editorArea.innerHTML = `
            <div class="card" style="padding:12px;border-radius:16px;">
              <div class="muted">Rich editor (content is stored as HTML)</div>
              <div style="height:8px"></div>
              <div id="rich" contenteditable="true" class="card" style="padding:12px;border-radius:14px;min-height:260px;background:rgba(0,0,0,.03);border:1px solid var(--border);">
                ${pg.richHtml || '<p>Start writing...</p>'}
              </div>
              <div class="muted" style="margin-top:8px;">Tip: Use headings, bold, lists. Paste images as links (GitHub Pages friendly).</div>
            </div>
          `;
        }else{
          editorArea.innerHTML = `
            <div class="card" style="padding:12px;border-radius:16px;">
              <div class="muted">Markdown editor</div>
              <div style="height:8px"></div>
              <textarea class="textarea" id="md" style="min-height:280px;">${escapeHtml(pg.markdown || '')}</textarea>
              <div class="muted" style="margin-top:8px;">Tip: Use # headings, **bold**, - lists, and \(LaTeX\) style math as text.</div>
            </div>
          `;
        }
      };
      renderEditor();

      const syncAndSave = async () => {
        pg.title = titleIn.value.trim() || 'Untitled';
        pg.tags = (tagsIn.value || '').split(' ').map(x=>x.trim()).filter(Boolean);
        if (pg.mode === 'rich'){
          pg.richHtml = editorWrap.querySelector('#rich')?.innerHTML || pg.richHtml;
        }else{
          pg.markdown = editorWrap.querySelector('#md')?.value || pg.markdown;
        }
        await NotebookStore.savePage(pg);
        pageTitleEl.textContent = pg.title;
        pageMetaEl.textContent = `Mode: ${pg.mode} · Updated: ${new Date(pg.updatedAt||Date.now()).toLocaleString()} · Tags: ${(pg.tags||[]).join(' ') || '—'}`;
        await refresh();
      };

      editorWrap.querySelector('#modeRich').addEventListener('click', () => { pg.mode='rich'; renderEditor(); });
      editorWrap.querySelector('#modeMd').addEventListener('click', () => { pg.mode='markdown'; renderEditor(); });
      editorWrap.querySelector('#saveBtn').addEventListener('click', syncAndSave);

      // autosave (lightweight)
      let autosaveTimer = null;
      editorWrap.addEventListener('input', () => {
        clearTimeout(autosaveTimer);
        autosaveTimer = setTimeout(syncAndSave, 700);
      });

      editorWrap.querySelector('#exportPgBtn').addEventListener('click', async () => {
        await syncAndSave();
        const blob = new Blob([JSON.stringify(pg, null, 2)], { type:'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `oopsphere_page_${pg.id}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
      });

      delBtn.onclick = async () => {
        if (!confirm('Delete this page?')) return;
        await NotebookStore.deletePage(pg.id);
        state.currentPageId = null;
        await refresh();
        renderEditorEmpty();
      };

      root.querySelector('#tmplBtn').onclick = async () => {
        const choice = prompt(
`Templates:
1) Lecture notes
2) Viva Q/A
3) Lab draft
4) Problem → Steps → Answer
Type 1/2/3/4:`,
'1'
        );
        const t = (choice||'1').trim();
        if (pg.mode === 'rich'){
          const rich = editorWrap.querySelector('#rich');
          if (!rich) return;
          rich.innerHTML = templateRich(t);
        }else{
          const md = editorWrap.querySelector('#md');
          if (!md) return;
          md.value = templateMd(t);
        }
        await syncAndSave();
      };
    }

    // export/import
    root.querySelector('#exportBtn').addEventListener('click', async () => {
      const pack = await NotebookStore.exportAll();
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type:'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `oopsphere_notebook_backup.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });

    root.querySelector('#importBtn').addEventListener('click', () => root.querySelector('#importFile').click());
    root.querySelector('#importFile').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const txt = await f.text();
      const blob = JSON.parse(txt);
      await NotebookStore.importAll(blob);
      state.currentPageId = null;
      await refresh();
      alert('Imported successfully!');
    });

    // create notebook
    root.querySelector('#newNbBtn').addEventListener('click', async () => {
      const t = prompt('Notebook name:', 'New notebook');
      if (!t) return;
      const nb = {
        id: 'nb_' + Math.random().toString(16).slice(2),
        title: t,
        sections: [{ id:'sec_' + Math.random().toString(16).slice(2), title:'Section 1' }],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      await NotebookStore.saveNotebook(nb);
      await refresh();
    });

    // search shortcuts
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'){
        e.preventDefault();
        searchEl.focus();
      }
    });
    searchEl.addEventListener('input', () => renderTree());

    await refresh();
  }
};

function templateRich(t){
  switch(t){
    case '2':
      return `<h2>Viva Q/A</h2><p><b>Topic:</b> </p><h3>Questions</h3><ol><li></li><li></li><li></li></ol><h3>Answers</h3><ol><li></li><li></li><li></li></ol><p><b>Extra:</b> common mistakes, key formulas.</p>`;
    case '3':
      return `<h2>Lab Draft</h2><p><b>Experiment:</b> </p><p><b>Objective:</b> </p><h3>Apparatus</h3><ul><li></li></ul><h3>Theory</h3><p></p><h3>Procedure</h3><ol><li></li></ol><h3>Data Table</h3><p>(Insert table / readings)</p><h3>Result</h3><p></p><h3>Discussion</h3><p></p>`;
    case '4':
      return `<h2>Problem</h2><p>Write the question here.</p><h3>Given</h3><ul><li></li></ul><h3>Steps</h3><ol><li></li></ol><h3>Answer</h3><p></p><h3>Check</h3><p>(units, sanity check)</p>`;
    default:
      return `<h2>Lecture Notes</h2><p><b>Course:</b> </p><p><b>Date:</b> </p><h3>Key points</h3><ul><li></li><li></li><li></li></ul><h3>Example</h3><p></p><h3>Formulas</h3><ul><li></li></ul><h3>Questions to practice</h3><ul><li></li></ul>`;
  }
}
function templateMd(t){
  switch(t){
    case '2':
      return `# Viva Q/A\n\n**Topic:**\n\n## Questions\n1. \n2. \n3. \n\n## Answers\n1. \n2. \n3. \n\n**Extra:** common mistakes, key formulas.`;
    case '3':
      return `# Lab Draft\n\n**Experiment:**\n**Objective:**\n\n## Apparatus\n- \n\n## Theory\n\n## Procedure\n1. \n\n## Data Table\n\n## Result\n\n## Discussion\n`;
    case '4':
      return `# Problem\n\nWrite the question here.\n\n## Given\n- \n\n## Steps\n1. \n\n## Answer\n\n## Check\n- units / sanity check`;
    default:
      return `# Lecture Notes\n\n**Course:**\n**Date:**\n\n## Key points\n- \n- \n\n## Example\n\n## Formulas\n- \n\n## Questions to practice\n- \n`;
  }
}
