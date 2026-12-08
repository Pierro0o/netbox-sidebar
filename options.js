const form = document.querySelector('form');
const field = document.querySelector('#hostname');
const status = document.querySelector('#status');

async function loadSettings() {
  try {
    const { hostnamePattern } = await chrome.storage.sync.get({
      hostnamePattern: DEFAULT_NETBOX_HOSTNAME,
    });
    field.value = hostnamePattern;
    field.defaultValue = hostnamePattern;
  } catch {
    status.textContent = 'Chrome could not load the hostname setting.';
  }
}

field.addEventListener('input', () => field.setCustomValidity(''));
form.addEventListener('submit', async event => {
  event.preventDefault();
  const hostnamePattern = field.value.trim().toLowerCase();
  if (!validNetBoxHostname(hostnamePattern)) {
    field.setCustomValidity('Enter a netboxapp.com hostname or wildcard pattern.');
    field.reportValidity();
    return;
  }
  try {
    await chrome.storage.sync.set({ hostnamePattern });
    field.value = hostnamePattern;
    status.textContent = 'Saved. Refresh your NetBox tabs to apply the setting.';
  } catch {
    status.textContent = 'Chrome could not save the hostname setting.';
  }
});

loadSettings();
