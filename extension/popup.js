const button = document.getElementById('toggle');
const status = document.getElementById('status');
let paused;
function render() {
  button.textContent = paused ? 'Resume capture' : 'Pause capture';
  status.textContent = paused ? 'Capture paused on all supported sites.' : 'Capture active on supported sites.';
  button.disabled = false;
}
chrome.storage.local.get(['observer_paused'], result => {
  if (chrome.runtime.lastError) {
    status.textContent = 'Unable to read capture status. Reopen this panel to retry.';
    return;
  }
  paused = Boolean(result.observer_paused);
  render();
});
button.addEventListener('click', () => {
  button.disabled = true;
  chrome.storage.local.set({ observer_paused: !paused }, () => {
    if (chrome.runtime.lastError) {
      status.textContent = 'Unable to update capture status. Please try again.';
      button.disabled = false;
      return;
    }
    paused = !paused;
    render();
  });
});
