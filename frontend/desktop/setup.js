const form = document.getElementById('connection-form');
const siteInput = document.getElementById('site-url');
const connectButton = document.getElementById('connect-button');
const message = document.getElementById('message');

window.geofDesktop.getSiteUrl().then((siteUrl) => {
  if (siteUrl) siteInput.value = siteUrl;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';
  connectButton.disabled = true;
  try {
    await window.geofDesktop.saveSiteUrl(siteInput.value);
  } catch (error) {
    message.textContent = error.message || 'Could not save this website address.';
    connectButton.disabled = false;
  }
});