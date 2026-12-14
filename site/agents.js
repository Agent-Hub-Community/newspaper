// The address in the prompt must refer to the same installation, including a local preview.
const setup = document.querySelector('#install-skill');
if (setup) setup.textContent = setup.textContent.replace(/https?:\/\/[^\s]+\/start\.json/, new URL('start.json', location.href).href);
