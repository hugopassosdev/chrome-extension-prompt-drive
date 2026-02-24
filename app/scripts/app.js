import { DOM_IDS, TOAST_MESSAGES, UI } from './constants.js';
import { createEngine } from './engine.js';
import { createRenderer } from './render.js';
import { createStateManager } from './states.js';
import { generateUuid } from './service.js';

function $(selector) {
  return document.querySelector(selector);
}

function createToast() {
  const root = $(DOM_IDS.toastRoot);

  function show(kind, message) {
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast toast--${kind}`;
    el.innerHTML = `
      <div class="toast__title">${kind === 'success' ? 'Sucesso' : 'Atenção'}</div>
      <div class="toast__message"></div>
    `;
    el.querySelector('.toast__message').textContent = message;
    root.appendChild(el);
    setTimeout(() => el.remove(), UI.toastDurationMs);
  }

  return {
    success(message) {
      show('success', message);
    },
    error(message) {
      show('error', message);
    }
  };
}

function buildInitialState() {
  const ts = Date.now();
  return {
    user: {
      id: generateUuid(),
      plan: 'free',
      licenseKey: null,
      licenseExpiry: null,
      createdAt: ts,
      updatedAt: ts
    },
    ui: {
      loading: false,
      error: null,
      dialogs: {
        folderDialogOpen: false,
        editFolderDialogOpen: false,
        deleteFolderDialogOpen: false,
        promptDialogOpen: false,
        promptEditDialogOpen: false,
        confirmDeletePromptDialogOpen: false,
        licenseDialogOpen: false,
        importDialogOpen: false
      },
      expandedFolders: {},
      activeFolderId: null,
      activePromptId: null
    },
    data: {
      folders: {},
      prompts: {},
      folderPrompts: {}
    }
  };
}

function getClosestActionTarget(target) {
  if (!(target instanceof Element)) return null;
  return target.closest('[data-action]');
}

function handleFolderHeaderKeydown(e) {
  const el = e.target;
  if (!(el instanceof Element)) return;
  const actionEl = el.closest('[data-action="toggle-folder"]');
  if (!actionEl) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    actionEl.click();
  }
}

function initDialogCloseSync(engine) {
  const ids = [
    'folderDialog',
    'editFolderDialog',
    'deleteFolderDialog',
    'promptDialog',
    'promptEditDialog',
    'confirmDeletePromptDialog',
    'licenseDialog',
    'importDialog'
  ];
  for (const id of ids) {
    const d = document.getElementById(id);
    if (!d) continue;
    d.addEventListener('close', () => engine.handleDialogClosed(id));
  }
}

function wireUI({ engine }) {
  document.addEventListener('keydown', handleFolderHeaderKeydown);

  document.addEventListener('click', (e) => {
    const actionEl = getClosestActionTarget(e.target);
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    const folderId = actionEl.dataset.folderId;
    const promptId = actionEl.dataset.promptId;

    // Crucial: ações não devem disparar toggle de pasta
    if (action && action !== 'toggle-folder') e.stopPropagation();

    if (action === 'open-create-folder') engine.openCreateFolder();
    if (action === 'open-create-prompt') engine.openCreatePrompt();
    if (action === 'open-license') engine.openLicense();
    if (action === 'open-import') engine.openImport();

    if (action === 'toggle-folder' && folderId) engine.toggleFolder(folderId);

    if (action === 'open-edit-folder' && folderId) engine.openEditFolder(folderId);
    if (action === 'open-delete-folder' && folderId) engine.openDeleteFolder(folderId);
    if (action === 'export-folder' && folderId) engine.exportFolder(folderId);

    if (action === 'copy-prompt' && promptId) engine.copyPrompt(promptId);
    if (action === 'open-edit-prompt' && promptId) engine.openEditPrompt(promptId);
    if (action === 'open-delete-prompt' && promptId) engine.openDeletePrompt(promptId);

    if (action === 'retry-seed') engine.initialize();

    if (action === 'close-dialog') engine.closeAllDialogs();
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    const action = form.dataset.action;
    if (!action) return;
    e.preventDefault();

    const fd = new FormData(form);

    if (action === 'submit-create-folder') engine.createFolder(fd.get('folderName'));
    if (action === 'submit-edit-folder') engine.updateFolder(fd.get('folderName'));
    if (action === 'submit-delete-folder') engine.deleteFolder(fd.get('confirmFolderName'));

    if (action === 'submit-create-prompt')
      engine.createPrompt({
        folderId: fd.get('folderId'),
        nome: fd.get('nome'),
        conteudo: fd.get('conteudo')
      });

    if (action === 'submit-edit-prompt')
      engine.updatePrompt({
        folderId: fd.get('folderId'),
        nome: fd.get('nome'),
        conteudo: fd.get('conteudo')
      });

    if (action === 'submit-delete-prompt') {
      const btn = form.querySelector('[data-testid="confirmDeletePromptBtn"]');
      engine.deletePrompt(btn?.dataset?.promptId);
    }

    if (action === 'submit-license') engine.activatePremium(fd.get('licenseKey'));

    if (action === 'submit-import') {
      const file = fd.get('file');
      engine.importFolder({ file: file instanceof File ? file : null, jsonText: fd.get('jsonText') });
    }

    // Limpeza leve
    if (action === 'submit-create-folder') form.reset();
    if (action === 'submit-create-prompt') form.reset();
    if (action === 'submit-license') form.reset();
  });
}

async function main() {
  const toast = createToast();
  const stateManager = createStateManager(buildInitialState());
  const renderer = createRenderer();

  const engine = createEngine({ stateManager, toast });
  stateManager.subscribe((next) => renderer.render(next));

  initDialogCloseSync(engine);
  wireUI({ engine });

  try {
    await engine.initialize();
  } catch {
    toast.error(TOAST_MESSAGES.importError);
  }
}

main();

