import { DOM_IDS } from './constants.js';

function $(selector) {
  return document.querySelector(selector);
}

function clearElement(el) {
  if (!el) return;
  el.innerHTML = '';
}

function formatPromptPreview(text) {
  const t = String(text ?? '');
  if (t.length <= 100) return t;
  return `${t.slice(0, 100)}...`;
}

function syncDialog(dialogEl, shouldOpen) {
  if (!dialogEl) return;
  if (shouldOpen && !dialogEl.open) dialogEl.showModal();
  if (!shouldOpen && dialogEl.open) dialogEl.close();
}

function setText(el, text) {
  if (!el) return;
  el.textContent = text;
}

function setInputValue(formEl, name, value) {
  if (!formEl) return;
  const field = formEl.querySelector(`[name="${name}"]`);
  if (field) field.value = value ?? '';
}

function buildFolderRow({ folder, promptCount, isExpanded, isPremium }) {
  const wrapper = document.createElement('article');
  wrapper.className = 'folder';
  wrapper.dataset.folderId = folder.id;

  const header = document.createElement('div');
  header.className = 'folder__header';
  header.setAttribute('role', 'button');
  header.setAttribute('tabindex', '0');
  header.setAttribute('aria-label', `Pasta ${folder.name}`);
  header.dataset.action = 'toggle-folder';
  header.dataset.folderId = folder.id;

  const left = document.createElement('div');
  left.className = 'folder__left';

  const icon = document.createElement('div');
  icon.className = 'folder__icon';
  icon.textContent = isExpanded ? '📂' : '📁';
  icon.setAttribute('aria-hidden', 'true');

  const meta = document.createElement('div');
  meta.className = 'folder__meta';

  const name = document.createElement('div');
  name.className = 'folder__name';
  name.textContent = folder.name;

  const count = document.createElement('div');
  count.className = 'folder__count';
  count.textContent = `${promptCount} prompt${promptCount === 1 ? '' : 's'}`;

  meta.appendChild(name);
  meta.appendChild(count);
  left.appendChild(icon);
  left.appendChild(meta);

  const actions = document.createElement('div');
  actions.className = 'folder__actions';

  if (isPremium) {
    const exportBtn = document.createElement('button');
    exportBtn.className = 'action-btn';
    exportBtn.type = 'button';
    exportBtn.title = 'Exportar pasta (Premium)';
    exportBtn.setAttribute('aria-label', 'Exportar pasta');
    exportBtn.dataset.action = 'export-folder';
    exportBtn.dataset.folderId = folder.id;
    exportBtn.textContent = '⤓';
    actions.appendChild(exportBtn);
  }

  const editBtn = document.createElement('button');
  editBtn.className = 'action-btn';
  editBtn.type = 'button';
  editBtn.title = 'Editar pasta';
  editBtn.setAttribute('aria-label', 'Editar pasta');
  editBtn.dataset.action = 'open-edit-folder';
  editBtn.dataset.folderId = folder.id;
  editBtn.textContent = '✏️';

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'action-btn action-btn--danger';
  deleteBtn.type = 'button';
  deleteBtn.title = 'Excluir pasta';
  deleteBtn.setAttribute('aria-label', 'Excluir pasta');
  deleteBtn.dataset.action = 'open-delete-folder';
  deleteBtn.dataset.folderId = folder.id;
  deleteBtn.textContent = '🗑️';

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  header.appendChild(left);
  header.appendChild(actions);
  wrapper.appendChild(header);

  const body = document.createElement('div');
  body.className = 'folder__body';
  body.dataset.folderId = folder.id;
  body.hidden = !isExpanded;

  wrapper.appendChild(body);

  return { wrapper, body };
}

function buildPromptRow({ prompt }) {
  const item = document.createElement('div');
  item.className = 'prompt';
  item.dataset.promptId = prompt.id;

  const left = document.createElement('div');
  left.className = 'prompt__left';

  const name = document.createElement('div');
  name.className = 'prompt__name';
  name.textContent = prompt.nome;

  const preview = document.createElement('div');
  preview.className = 'prompt__preview';
  preview.textContent = formatPromptPreview(prompt.conteudo);

  left.appendChild(name);
  left.appendChild(preview);

  const actions = document.createElement('div');
  actions.className = 'prompt__actions';

  const copyBtn = document.createElement('button');
  copyBtn.className = 'action-btn';
  copyBtn.type = 'button';
  copyBtn.title = 'Copiar para a área de transferência';
  copyBtn.setAttribute('aria-label', 'Copiar prompt');
  copyBtn.dataset.action = 'copy-prompt';
  copyBtn.dataset.promptId = prompt.id;
  copyBtn.textContent = '📋';

  const editBtn = document.createElement('button');
  editBtn.className = 'action-btn';
  editBtn.type = 'button';
  editBtn.title = 'Editar prompt';
  editBtn.setAttribute('aria-label', 'Editar prompt');
  editBtn.dataset.action = 'open-edit-prompt';
  editBtn.dataset.promptId = prompt.id;
  editBtn.textContent = '✏️';

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'action-btn action-btn--danger';
  deleteBtn.type = 'button';
  deleteBtn.title = 'Excluir prompt';
  deleteBtn.setAttribute('aria-label', 'Excluir prompt');
  deleteBtn.dataset.action = 'open-delete-prompt';
  deleteBtn.dataset.promptId = prompt.id;
  deleteBtn.textContent = '🗑️';

  actions.appendChild(copyBtn);
  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  item.appendChild(left);
  item.appendChild(actions);
  return item;
}

export function createRenderer() {
  const els = {
    foldersContainer: $(DOM_IDS.foldersContainer),
    promptCounter: $(DOM_IDS.promptCounter),
    userPlanBadge: $(DOM_IDS.userPlanBadge),
    btnImportFolder: $(DOM_IDS.btnImportFolder),
    // dialogs
    folderDialog: $(DOM_IDS.folderDialog),
    editFolderDialog: $(DOM_IDS.editFolderDialog),
    deleteFolderDialog: $(DOM_IDS.deleteFolderDialog),
    promptDialog: $(DOM_IDS.promptDialog),
    promptEditDialog: $(DOM_IDS.promptEditDialog),
    confirmDeletePromptDialog: $(DOM_IDS.confirmDeletePromptDialog),
    licenseDialog: $(DOM_IDS.licenseDialog),
    importDialog: $(DOM_IDS.importDialog)
  };

  function render(state) {
    const isPremium = state.user.plan === 'premium';
    const promptCount = Object.keys(state.data.prompts).length;

    setText(els.promptCounter, isPremium ? `${promptCount} / ∞` : `${promptCount} / 5`);
    setText(els.userPlanBadge, isPremium ? 'Premium' : 'Free');
    els.userPlanBadge.classList.toggle('badge--premium', isPremium);
    els.userPlanBadge.classList.toggle('badge--free', !isPremium);

    if (els.btnImportFolder) els.btnImportFolder.style.display = isPremium ? '' : 'none';

    // Dialog open/close sync
    syncDialog(els.folderDialog, state.ui.dialogs.folderDialogOpen);
    syncDialog(els.editFolderDialog, state.ui.dialogs.editFolderDialogOpen);
    syncDialog(els.deleteFolderDialog, state.ui.dialogs.deleteFolderDialogOpen);
    syncDialog(els.promptDialog, state.ui.dialogs.promptDialogOpen);
    syncDialog(els.promptEditDialog, state.ui.dialogs.promptEditDialogOpen);
    syncDialog(els.confirmDeletePromptDialog, state.ui.dialogs.confirmDeletePromptDialogOpen);
    syncDialog(els.licenseDialog, state.ui.dialogs.licenseDialogOpen);
    syncDialog(els.importDialog, state.ui.dialogs.importDialogOpen);

    // Pre-fill dialogs from active ids
    if (state.ui.dialogs.editFolderDialogOpen && els.editFolderDialog) {
      const folder = state.data.folders[state.ui.activeFolderId];
      if (folder) setInputValue(els.editFolderDialog, 'folderName', folder.name);
    }
    if (state.ui.dialogs.deleteFolderDialogOpen && els.deleteFolderDialog) {
      const folder = state.data.folders[state.ui.activeFolderId];
      const subtitle = els.deleteFolderDialog.querySelector('[data-testid="deleteFolderSubtitle"]');
      setText(subtitle, folder ? `Você está prestes a excluir: ${folder.name}` : '');
      setInputValue(els.deleteFolderDialog, 'confirmFolderName', '');
    }

    // Folder select options in prompt dialogs
    const folderList = Object.values(state.data.folders).sort((a, b) => a.name.localeCompare(b.name));
    const promptFolderSelect = els.promptDialog?.querySelector('[name="folderId"]');
    const promptEditFolderSelect = els.promptEditDialog?.querySelector('[name="folderId"]');
    if (promptFolderSelect) {
      promptFolderSelect.innerHTML = '';
      for (const f of folderList) {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = f.name;
        promptFolderSelect.appendChild(opt);
      }
    }
    if (promptEditFolderSelect) {
      promptEditFolderSelect.innerHTML = '';
      for (const f of folderList) {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = f.name;
        promptEditFolderSelect.appendChild(opt);
      }
    }

    if (state.ui.dialogs.promptEditDialogOpen && els.promptEditDialog) {
      const prompt = state.data.prompts[state.ui.activePromptId];
      if (prompt) {
        setInputValue(els.promptEditDialog, 'folderId', prompt.folderId);
        setInputValue(els.promptEditDialog, 'nome', prompt.nome);
        setInputValue(els.promptEditDialog, 'conteudo', prompt.conteudo);
      }
    }

    if (state.ui.dialogs.confirmDeletePromptDialogOpen && els.confirmDeletePromptDialog) {
      const confirmBtn = els.confirmDeletePromptDialog.querySelector('[data-testid="confirmDeletePromptBtn"]');
      if (confirmBtn) confirmBtn.dataset.promptId = state.ui.activePromptId ?? '';
    }

    // Main content states
    clearElement(els.foldersContainer);

    if (state.ui.loading) {
      const loading = document.createElement('div');
      loading.className = 'empty';
      loading.textContent = 'Carregando...';
      els.foldersContainer.appendChild(loading);
      return;
    }

    if (state.ui.error) {
      const err = document.createElement('div');
      err.className = 'empty';
      err.textContent = `Erro: ${state.ui.error.message}`;
      const retry = document.createElement('button');
      retry.className = 'btn btn--primary';
      retry.type = 'button';
      retry.style.marginTop = '10px';
      retry.dataset.action = 'retry-seed';
      retry.textContent = 'Tentar novamente';
      err.appendChild(document.createElement('div'));
      err.appendChild(retry);
      els.foldersContainer.appendChild(err);
      return;
    }

    const folders = Object.values(state.data.folders).sort((a, b) => a.name.localeCompare(b.name));
    if (folders.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'Nenhuma pasta criada ainda.';
      els.foldersContainer.appendChild(empty);
      return;
    }

    for (const folder of folders) {
      const ids = state.data.folderPrompts[folder.id] ?? [];
      const isExpanded = Boolean(state.ui.expandedFolders[folder.id]);
      const { wrapper, body } = buildFolderRow({
        folder,
        promptCount: ids.length,
        isExpanded,
        isPremium
      });

      if (isExpanded) {
        clearElement(body);
        const prompts = ids
          .map((id) => state.data.prompts[id])
          .filter(Boolean)
          .sort((a, b) => a.nome.localeCompare(b.nome));

        if (prompts.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'empty';
          empty.textContent = 'Esta pasta ainda não possui prompts.';
          body.appendChild(empty);
        } else {
          for (const p of prompts) body.appendChild(buildPromptRow({ prompt: p }));
        }
      }

      els.foldersContainer.appendChild(wrapper);
    }
  }

  return { render };
}

