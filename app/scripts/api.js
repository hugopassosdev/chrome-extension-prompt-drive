function log(action, payload) {
  // Backend stub: aqui no futuro vira fetch/GraphQL/etc.
  // Por enquanto, apenas registramos a intenção.
  // eslint-disable-next-line no-console
  console.log(`[api] ${action}`, payload);
}

// Pasta
export function createFolder(payload) {
  log('createFolder', payload);
}

export function updateFolder(payload) {
  log('updateFolder', payload);
}

export function deleteFolder(payload) {
  log('deleteFolder', payload);
}

// Prompt
export function createPrompt(payload) {
  log('createPrompt', payload);
}

export function updatePrompt(payload) {
  log('updatePrompt', payload);
}

export function deletePrompt(payload) {
  log('deletePrompt', payload);
}

// Licença / Premium
export function activateLicenseKey(payload) {
  log('activateLicenseKey', payload);
}

