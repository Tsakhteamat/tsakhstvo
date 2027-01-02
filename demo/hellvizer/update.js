// A newer version of the app (src-tauri/src/update.rs): the word in the top row of the widget, and the row
// with the version in the settings.

// what the word in the settings says; result: how the last look by hand ended
function updateText({ version, loading }, result) {
  if (loading != null) return `Завантажую ${loading}%`;
  if (version) return `Оновити до ${version}`;
  return { looking: 'Дивлюся…', none: 'Це найновіша', error: 'Не вдалося перевірити' }[result] || 'Перевірити оновлення';
}

function createUpdate(api, onError) {
  let state = { version: null, loading: null }, result = null, busy = false;
  const listeners = [];
  const tell = () => listeners.forEach(f => f(state));
  api.onUpdate(s => { state = s; tell(); });
  return {
    get state() { return state; },
    get text() { return updateText(state, result); },
    onChange(f) { listeners.push(f); f(state); },
    // looks for a newer version, or installs the one already found
    async go() {
      if (busy || state.loading != null) return;
      busy = true;
      try {
        if (state.version) await api.updateNow();
        else {
          result = 'looking';
          tell();
          state = await api.updateLook();
          result = state.version ? null : 'none';
        }
      } catch (e) {
        if (state.version) onError(e);
        else result = 'error';
      }
      busy = false;
      tell();
    },
  };
}

if (typeof module !== 'undefined') module.exports = { updateText, createUpdate };
