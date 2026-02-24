function deepMerge(target, patch) {
  if (patch === null || typeof patch !== 'object') return patch;
  if (Array.isArray(patch)) return patch.slice();
  const out = { ...(target ?? {}) };
  for (const [k, v] of Object.entries(patch)) {
    const prev = out[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = deepMerge(prev, v);
    else out[k] = v;
  }
  return out;
}

export function createStateManager(initialState) {
  let state = initialState;
  const listeners = new Set();

  function getState() {
    return state;
  }

  function setState(next) {
    const prev = state;
    const computed = typeof next === 'function' ? next(prev) : deepMerge(prev, next);
    state = computed;
    for (const l of listeners) l(state, prev);
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function unsubscribe(listener) {
    listeners.delete(listener);
  }

  function getPromptCountTotal() {
    return Object.keys(state?.data?.prompts ?? {}).length;
  }

  return { getState, setState, subscribe, unsubscribe, getPromptCountTotal };
}

