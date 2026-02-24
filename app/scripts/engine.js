import { FREE_MAX_PROMPTS, SALES_LANDING_PAGE_URL, TOAST_MESSAGES } from './constants.js';
import * as api from './api.js';
import {
  copyToClipboard,
  downloadJson,
  ensureUniqueName,
  generateUuid,
  isUuid,
  openSalesLandingPage,
  parseJsonSafe,
  readFileAsText,
  validateLicenseKey,
  nowMs
} from './service.js';

function buildInlineFallbackSeed() {
  const t = 1704067200000;
  const folders = [
    { id: '4b7e7d37-6f31-4f0d-9f54-2b2ab2f3b3c1', name: 'Marketing', createdAt: t, updatedAt: t },
    { id: 'c1d98f0a-7b46-46e2-9f8d-5b2b4d7db2ac', name: 'Desenvolvimento', createdAt: t + 86400000, updatedAt: t + 86400000 },
    { id: 'e4d9f1a8-2c2e-4b0a-bc39-2a826f6d5f80', name: 'Suporte', createdAt: t + 2 * 86400000, updatedAt: t + 2 * 86400000 }
  ];

  const prompts = [
    {
      id: 'b7a7c0ef-7e8e-4e12-8a16-ec0a7a9aaf63',
      folderId: folders[0].id,
      nome: 'Post para Redes Sociais',
      conteudo: 'Crie um post engajador para [plataforma] sobre [tema]. Inclua uma chamada para ação clara e use uma linguagem [tom].',
      createdAt: t,
      updatedAt: t
    },
    {
      id: '8a1f2c26-7c78-4e34-9aa9-b9f2bd7d0f0a',
      folderId: folders[0].id,
      nome: 'Email Marketing',
      conteudo:
        'Escreva um email de marketing para promover [produto/serviço]. O email deve ser persuasivo, mas não agressivo, e destacar os principais benefícios.',
      createdAt: t + 3600000,
      updatedAt: t + 3600000
    },
    {
      id: '2f6a3a1f-5e1f-4df5-8d9f-2e3f2a8d9e91',
      folderId: folders[1].id,
      nome: 'Revisão de Código',
      conteudo: 'Revise o seguinte código [código] e forneça feedback sobre: performance, segurança, legibilidade e boas práticas.',
      createdAt: t + 86400000,
      updatedAt: t + 86400000
    },
    {
      id: '5d8b8a3c-9b2c-4e01-9a9e-5cb2b7d9a1d1',
      folderId: folders[1].id,
      nome: 'Documentação de API',
      conteudo: 'Crie documentação completa para a API [nome]. Inclua exemplos de requisições, respostas e casos de uso.',
      createdAt: t + 90000000,
      updatedAt: t + 90000000
    },
    {
      id: 'd0c7a9ce-9d2b-4f72-a5a0-1ad9d0f1e8c2',
      folderId: folders[2].id,
      nome: 'Resposta de Suporte',
      conteudo:
        'Crie uma resposta profissional e empática para o seguinte problema do cliente: [descrição do problema]. A resposta deve ser clara e oferecer uma solução.',
      createdAt: t + 2 * 86400000,
      updatedAt: t + 2 * 86400000
    }
  ];

  return { folders, prompts };
}

function normalizeSeedToState(seed) {
  const now = nowMs();
  const folders = {};
  const prompts = {};
  const folderPrompts = {};

  const folderList = Array.isArray(seed?.folders) ? seed.folders : [];
  for (const f of folderList) {
    const id = isUuid(f?.id) ? f.id : generateUuid();
    const folder = {
      id,
      name: String(f?.name ?? 'Nova pasta').trim() || 'Nova pasta',
      createdAt: Number.isFinite(f?.createdAt) ? f.createdAt : now,
      updatedAt: Number.isFinite(f?.updatedAt) ? f.updatedAt : now
    };
    folders[id] = folder;
    folderPrompts[id] = [];
  }

  const promptList = Array.isArray(seed?.prompts) ? seed.prompts : [];
  for (const p of promptList) {
    const promptId = isUuid(p?.id) ? p.id : generateUuid();
    const folderId = folders[p?.folderId]?.id ? p.folderId : Object.keys(folders)[0];
    if (!folderId) continue;
    const prompt = {
      id: promptId,
      folderId,
      nome: String(p?.nome ?? '').trim(),
      conteudo: String(p?.conteudo ?? '').trim(),
      createdAt: Number.isFinite(p?.createdAt) ? p.createdAt : now,
      updatedAt: Number.isFinite(p?.updatedAt) ? p.updatedAt : now
    };
    if (!prompt.nome || !prompt.conteudo) continue;
    prompts[promptId] = prompt;
    folderPrompts[folderId] = folderPrompts[folderId] ?? [];
    folderPrompts[folderId].push(promptId);
  }

  // Garantia: todas as pastas têm array
  for (const fid of Object.keys(folders)) folderPrompts[fid] = folderPrompts[fid] ?? [];

  return { folders, prompts, folderPrompts };
}

async function loadSeedRobust() {
  const paths = ['./data/seed.json', '/data/seed.json', 'data/seed.json'];
  let lastErr = null;

  for (const path of paths) {
    try {
      const res = await fetch(path);
      if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar seed: ${path}`);
      const text = await res.text();
      const parsed = parseJsonSafe(text);
      if (!parsed.ok) {
        // eslint-disable-next-line no-console
        console.warn('[seed] Falha ao fazer parse', { path, ...parsed.debug, error: String(parsed.error) });
        throw parsed.error;
      }
      return parsed.value;
    } catch (err) {
      lastErr = err;
      // eslint-disable-next-line no-console
      console.warn('[seed] Falha ao carregar', { path, error: String(err) });
    }
  }

  if (lastErr) throw lastErr;
  throw new Error('Falha desconhecida ao carregar seed');
}

export function createEngine({ stateManager, toast }) {
  async function initialize() {
    stateManager.setState({ ui: { loading: true, error: null } });
    try {
      const seed = await loadSeedRobust().catch(() => buildInlineFallbackSeed());
      const data = normalizeSeedToState(seed);
      stateManager.setState((prev) => ({
        ...prev,
        ui: {
          ...prev.ui,
          loading: false,
          error: null
        },
        data
      }));
    } catch (err) {
      stateManager.setState((prev) => ({
        ...prev,
        ui: {
          ...prev.ui,
          loading: false,
          error: { message: 'Não foi possível inicializar o app. Verifique o seed.json.' }
        }
      }));
    }
  }

  function closeAllDialogs() {
    stateManager.setState((prev) => ({
      ...prev,
      ui: {
        ...prev.ui,
        dialogs: Object.fromEntries(Object.keys(prev.ui.dialogs).map((k) => [k, false]))
      }
    }));
  }

  function setDialogOpen(dialogKey, isOpen) {
    stateManager.setState((prev) => ({
      ...prev,
      ui: { ...prev.ui, dialogs: { ...prev.ui.dialogs, [dialogKey]: isOpen } }
    }));
  }

  function requirePremiumOrUpsell() {
    const { user } = stateManager.getState();
    if (user.plan === 'premium') return true;
    toast.error(TOAST_MESSAGES.premiumFeature);
    openSalesLandingPage(SALES_LANDING_PAGE_URL);
    return false;
  }

  function toggleFolder(folderId) {
    stateManager.setState((prev) => ({
      ...prev,
      ui: {
        ...prev.ui,
        expandedFolders: {
          ...prev.ui.expandedFolders,
          [folderId]: !prev.ui.expandedFolders[folderId]
        }
      }
    }));
  }

  function openCreateFolder() {
    setDialogOpen('folderDialogOpen', true);
  }

  function createFolder(folderName) {
    try {
      const name = String(folderName ?? '').trim();
      if (!name) {
        toast.error(TOAST_MESSAGES.folderError);
        return;
      }
      const folderId = generateUuid();
      const userId = stateManager.getState().user.id;
      const ts = nowMs();
      api.createFolder({ userId, folderId, folderName: name });
      stateManager.setState((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          folders: {
            ...prev.data.folders,
            [folderId]: { id: folderId, name, createdAt: ts, updatedAt: ts }
          },
          folderPrompts: { ...prev.data.folderPrompts, [folderId]: [] }
        },
        ui: { ...prev.ui, dialogs: { ...prev.ui.dialogs, folderDialogOpen: false } }
      }));
      toast.success(TOAST_MESSAGES.folderCreated);
    } catch {
      toast.error(TOAST_MESSAGES.folderError);
    }
  }

  function openEditFolder(folderId) {
    stateManager.setState((prev) => ({
      ...prev,
      ui: { ...prev.ui, activeFolderId: folderId, dialogs: { ...prev.ui.dialogs, editFolderDialogOpen: true } }
    }));
  }

  function updateFolder(folderName) {
    try {
      const state = stateManager.getState();
      const folderId = state.ui.activeFolderId;
      const folder = state.data.folders[folderId];
      const name = String(folderName ?? '').trim();
      if (!folder || !name) {
        toast.error(TOAST_MESSAGES.folderError);
        return;
      }
      const userId = state.user.id;
      api.updateFolder({ userId, folderId, folderName: name });
      stateManager.setState((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          folders: {
            ...prev.data.folders,
            [folderId]: { ...prev.data.folders[folderId], name, updatedAt: nowMs() }
          }
        },
        ui: { ...prev.ui, dialogs: { ...prev.ui.dialogs, editFolderDialogOpen: false } }
      }));
      toast.success(TOAST_MESSAGES.folderUpdated);
    } catch {
      toast.error(TOAST_MESSAGES.folderError);
    }
  }

  function openDeleteFolder(folderId) {
    stateManager.setState((prev) => ({
      ...prev,
      ui: { ...prev.ui, activeFolderId: folderId, dialogs: { ...prev.ui.dialogs, deleteFolderDialogOpen: true } }
    }));
  }

  function deleteFolder(typedName) {
    const state = stateManager.getState();
    const folderId = state.ui.activeFolderId;
    const folder = state.data.folders[folderId];
    if (!folder) {
      toast.error(TOAST_MESSAGES.folderDeleteError);
      return;
    }
    if (String(typedName ?? '') !== folder.name) {
      toast.error(TOAST_MESSAGES.folderNameMismatch);
      return;
    }
    try {
      const userId = state.user.id;
      api.deleteFolder({ userId, folderId });

      const promptIds = state.data.folderPrompts[folderId] ?? [];
      const nextPrompts = { ...state.data.prompts };
      for (const pid of promptIds) delete nextPrompts[pid];

      const nextFolders = { ...state.data.folders };
      delete nextFolders[folderId];

      const nextFolderPrompts = { ...state.data.folderPrompts };
      delete nextFolderPrompts[folderId];

      const nextExpanded = { ...state.ui.expandedFolders };
      delete nextExpanded[folderId];

      stateManager.setState((prev) => ({
        ...prev,
        data: { ...prev.data, folders: nextFolders, prompts: nextPrompts, folderPrompts: nextFolderPrompts },
        ui: {
          ...prev.ui,
          expandedFolders: nextExpanded,
          activeFolderId: null,
          dialogs: { ...prev.ui.dialogs, deleteFolderDialogOpen: false }
        }
      }));
      toast.success(TOAST_MESSAGES.folderDeleted);
    } catch {
      toast.error(TOAST_MESSAGES.folderDeleteError);
    }
  }

  function openCreatePrompt() {
    const state = stateManager.getState();
    const total = Object.keys(state.data.prompts).length;
    if (state.user.plan === 'free' && total >= FREE_MAX_PROMPTS) {
      toast.error(TOAST_MESSAGES.limitReached);
      openSalesLandingPage(SALES_LANDING_PAGE_URL);
      return;
    }
    if (Object.keys(state.data.folders).length === 0) {
      toast.error('Crie uma pasta antes de criar um prompt.');
      return;
    }
    setDialogOpen('promptDialogOpen', true);
  }

  function createPrompt(payload) {
    try {
      const state = stateManager.getState();
      const total = Object.keys(state.data.prompts).length;
      if (state.user.plan === 'free' && total >= FREE_MAX_PROMPTS) {
        toast.error(TOAST_MESSAGES.limitReached);
        openSalesLandingPage(SALES_LANDING_PAGE_URL);
        return;
      }
      const folderId = String(payload?.folderId ?? '');
      const nome = String(payload?.nome ?? '').trim();
      const conteudo = String(payload?.conteudo ?? '').trim();
      if (!folderId || !nome || !conteudo) {
        toast.error(TOAST_MESSAGES.promptError);
        return;
      }
      const id = generateUuid();
      const userId = state.user.id;
      api.createPrompt({ userId, prompt: { id, folderId, nome, conteudo } });
      const ts = nowMs();
      stateManager.setState((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          prompts: {
            ...prev.data.prompts,
            [id]: { id, folderId, nome, conteudo, createdAt: ts, updatedAt: ts }
          },
          folderPrompts: {
            ...prev.data.folderPrompts,
            [folderId]: [...(prev.data.folderPrompts[folderId] ?? []), id]
          }
        },
        ui: { ...prev.ui, dialogs: { ...prev.ui.dialogs, promptDialogOpen: false } }
      }));
      toast.success(TOAST_MESSAGES.promptCreated);
    } catch {
      toast.error(TOAST_MESSAGES.promptError);
    }
  }

  function openEditPrompt(promptId) {
    stateManager.setState((prev) => ({
      ...prev,
      ui: { ...prev.ui, activePromptId: promptId, dialogs: { ...prev.ui.dialogs, promptEditDialogOpen: true } }
    }));
  }

  function updatePrompt(payload) {
    try {
      const state = stateManager.getState();
      const promptId = state.ui.activePromptId;
      const current = state.data.prompts[promptId];
      if (!current) {
        toast.error(TOAST_MESSAGES.promptError);
        return;
      }
      const folderId = String(payload?.folderId ?? current.folderId);
      const nome = String(payload?.nome ?? current.nome).trim();
      const conteudo = String(payload?.conteudo ?? current.conteudo).trim();
      if (!folderId || !nome || !conteudo) {
        toast.error(TOAST_MESSAGES.promptError);
        return;
      }
      const userId = state.user.id;
      api.updatePrompt({ userId, promptId, patch: { folderId, nome, conteudo } });

      stateManager.setState((prev) => {
        const prevPrompt = prev.data.prompts[promptId];
        const fromFolder = prevPrompt.folderId;
        const toFolder = folderId;

        const nextFolderPrompts = { ...prev.data.folderPrompts };
        if (fromFolder !== toFolder) {
          nextFolderPrompts[fromFolder] = (nextFolderPrompts[fromFolder] ?? []).filter((id) => id !== promptId);
          nextFolderPrompts[toFolder] = [...(nextFolderPrompts[toFolder] ?? []), promptId];
        }

        return {
          ...prev,
          data: {
            ...prev.data,
            prompts: {
              ...prev.data.prompts,
              [promptId]: { ...prev.data.prompts[promptId], folderId, nome, conteudo, updatedAt: nowMs() }
            },
            folderPrompts: nextFolderPrompts
          },
          ui: { ...prev.ui, dialogs: { ...prev.ui.dialogs, promptEditDialogOpen: false } }
        };
      });

      toast.success(TOAST_MESSAGES.promptUpdated);
    } catch {
      toast.error(TOAST_MESSAGES.promptError);
    }
  }

  function openDeletePrompt(promptId) {
    stateManager.setState((prev) => ({
      ...prev,
      ui: { ...prev.ui, activePromptId: promptId, dialogs: { ...prev.ui.dialogs, confirmDeletePromptDialogOpen: true } }
    }));
  }

  function deletePrompt(promptIdParam) {
    try {
      const state = stateManager.getState();
      const promptId = promptIdParam ?? state.ui.activePromptId;
      const prompt = state.data.prompts[promptId];
      if (!prompt) {
        toast.error(TOAST_MESSAGES.promptError);
        return;
      }
      const userId = state.user.id;
      api.deletePrompt({ userId, promptId });

      stateManager.setState((prev) => {
        const p = prev.data.prompts[promptId];
        if (!p) return prev;
        const nextPrompts = { ...prev.data.prompts };
        delete nextPrompts[promptId];
        const nextFolderPrompts = {
          ...prev.data.folderPrompts,
          [p.folderId]: (prev.data.folderPrompts[p.folderId] ?? []).filter((id) => id !== promptId)
        };
        return {
          ...prev,
          data: { ...prev.data, prompts: nextPrompts, folderPrompts: nextFolderPrompts },
          ui: { ...prev.ui, dialogs: { ...prev.ui.dialogs, confirmDeletePromptDialogOpen: false }, activePromptId: null }
        };
      });

      toast.success(TOAST_MESSAGES.promptDeleted);
    } catch {
      toast.error(TOAST_MESSAGES.promptError);
    }
  }

  async function copyPrompt(promptId) {
    try {
      const state = stateManager.getState();
      const prompt = state.data.prompts[promptId];
      if (!prompt) throw new Error('prompt_not_found');
      await copyToClipboard(prompt.conteudo);
      toast.success(TOAST_MESSAGES.shareSuccess);
    } catch {
      toast.error(TOAST_MESSAGES.shareError);
    }
  }

  async function exportFolder(folderId) {
    if (!requirePremiumOrUpsell()) return;
    try {
      const state = stateManager.getState();
      const folder = state.data.folders[folderId];
      if (!folder) throw new Error('folder_not_found');
      const ids = state.data.folderPrompts[folderId] ?? [];
      const prompts = ids.map((id) => state.data.prompts[id]).filter(Boolean);
      const payload = { folder, prompts };
      const jsonText = JSON.stringify(payload, null, 2);
      await copyToClipboard(jsonText);
      downloadJson(`prompt-drive_${folder.name}.json`, jsonText);
      toast.success(TOAST_MESSAGES.exportSuccess);
    } catch {
      toast.error(TOAST_MESSAGES.exportError);
    }
  }

  function openLicense() {
    setDialogOpen('licenseDialogOpen', true);
  }

  function activatePremium(key) {
    try {
      const state = stateManager.getState();
      const res = validateLicenseKey(key);
      if (!res.ok) {
        toast.error(TOAST_MESSAGES.invalidKey);
        return;
      }
      api.activateLicenseKey({ userId: state.user.id, licenseKey: String(key ?? '').trim() });
      const expiry = res.expiresAt;
      stateManager.setState((prev) => ({
        ...prev,
        user: {
          ...prev.user,
          plan: 'premium',
          licenseKey: String(key ?? '').trim(),
          licenseExpiry: expiry,
          updatedAt: nowMs()
        },
        ui: { ...prev.ui, dialogs: { ...prev.ui.dialogs, licenseDialogOpen: false } }
      }));
      const date = new Date(expiry).toLocaleDateString('pt-BR');
      toast.success(`${TOAST_MESSAGES.premiumActivated} ${date}`);
    } catch {
      toast.error(TOAST_MESSAGES.invalidKey);
    }
  }

  function openImport() {
    if (!requirePremiumOrUpsell()) return;
    setDialogOpen('importDialogOpen', true);
  }

  async function importFolder({ file, jsonText }) {
    if (!requirePremiumOrUpsell()) return;
    try {
      const textFromFile = await readFileAsText(file);
      const raw = (textFromFile || String(jsonText ?? '')).trim();
      const parsed = parseJsonSafe(raw);
      if (!parsed.ok) throw new Error('invalid_json');

      const payload = parsed.value;
      const folderRaw = payload?.folder;
      const promptsRaw = payload?.prompts;
      if (!folderRaw || !Array.isArray(promptsRaw)) throw new Error('invalid_schema');

      const state = stateManager.getState();
      const existingFolderNames = Object.values(state.data.folders).map((f) => f.name);
      const folderNameBase = String(folderRaw?.name ?? '').trim() || 'Nova pasta';
      const folderName = ensureUniqueName(folderNameBase, existingFolderNames);
      const folderId = generateUuid();
      const ts = nowMs();

      const existingPromptNamesInTarget = [];
      const nextPrompts = {};
      const nextPromptIds = [];

      for (const p of promptsRaw) {
        const nomeBase = String(p?.nome ?? '').trim();
        const conteudo = String(p?.conteudo ?? '').trim();
        if (!nomeBase || !conteudo) continue;

        const nome = ensureUniqueName(nomeBase, existingPromptNamesInTarget);
        existingPromptNamesInTarget.push(nome);

        const pid = generateUuid();
        nextPrompts[pid] = {
          id: pid,
          folderId,
          nome,
          conteudo,
          createdAt: Number.isFinite(p?.createdAt) ? p.createdAt : ts,
          updatedAt: Number.isFinite(p?.updatedAt) ? p.updatedAt : ts
        };
        nextPromptIds.push(pid);
      }

      stateManager.setState((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          folders: {
            ...prev.data.folders,
            [folderId]: { id: folderId, name: folderName, createdAt: ts, updatedAt: ts }
          },
          prompts: { ...prev.data.prompts, ...nextPrompts },
          folderPrompts: { ...prev.data.folderPrompts, [folderId]: nextPromptIds }
        },
        ui: { ...prev.ui, dialogs: { ...prev.ui.dialogs, importDialogOpen: false } }
      }));

      toast.success(TOAST_MESSAGES.importSuccess);
    } catch {
      toast.error(TOAST_MESSAGES.importError);
    }
  }

  function handleDialogClosed(dialogId) {
    // Mantém state como fonte da verdade: se o usuário fechar via ESC,
    // sincronizamos os flags para false.
    const map = {
      folderDialog: 'folderDialogOpen',
      editFolderDialog: 'editFolderDialogOpen',
      deleteFolderDialog: 'deleteFolderDialogOpen',
      promptDialog: 'promptDialogOpen',
      promptEditDialog: 'promptEditDialogOpen',
      confirmDeletePromptDialog: 'confirmDeletePromptDialogOpen',
      licenseDialog: 'licenseDialogOpen',
      importDialog: 'importDialogOpen'
    };
    const key = map[dialogId];
    if (!key) return;
    setDialogOpen(key, false);
  }

  return {
    initialize,
    closeAllDialogs,
    handleDialogClosed,
    toggleFolder,
    openCreateFolder,
    createFolder,
    openEditFolder,
    updateFolder,
    openDeleteFolder,
    deleteFolder,
    openCreatePrompt,
    createPrompt,
    openEditPrompt,
    updatePrompt,
    openDeletePrompt,
    deletePrompt,
    copyPrompt,
    exportFolder,
    openLicense,
    activatePremium,
    openImport,
    importFolder
  };
}

