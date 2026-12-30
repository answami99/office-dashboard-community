// Only the dashboard frame receives a private port for its browser session.
if (window === window.top) {
  const themeSlot = 'office-dashboard-appearance';
  const root = document.documentElement;
  const scheme = document.querySelector('meta[name="color-scheme"]');
  function paint(mode) {
    if (mode !== 'dark' && mode !== 'light') return;
    const color = mode === 'dark' ? '#201815' : '#fbf8ed';
    root.dataset.appearance = mode;
    root.style.colorScheme = 'only ' + mode;
    root.style.backgroundColor = document.body.style.backgroundColor = color;
    scheme.content = mode;
    const previous = document.querySelector('meta[name="theme-color"]');
    if (previous.content !== color) {
      const tag = document.createElement('meta');
      tag.name = 'theme-color';
      tag.content = color;
      previous.replaceWith(tag);
    }
  }
  // Allow the embedded dashboard to supply the initial choice on a new device.
  try { paint(localStorage.getItem(themeSlot)); } catch {}
  window.addEventListener('pageshow', () => paint(root.dataset.appearance));
  const frame = document.createElement('iframe');
  frame.title = 'Office Dashboard';
  frame.allow = 'clipboard-read; clipboard-write';
  const status = document.getElementById('status');
  const endpoint = 'YOUR_APPS_SCRIPT_EXEC_URL';
  const timeout = setTimeout(() => {
    document.body.className = 'blocked';
    status.hidden = false;
    status.textContent = 'Unable to connect. Allow site storage for this dashboard and reload the page.';
  }, 30000);
  window.addEventListener('message', function ready(event) {
    if (!/^https:\/\/(?:[a-z0-9-]+\.)*googleusercontent\.com$/.test(event.origin) || !event.source) return;
    if (event.data === 'office-handshake-20') {
      let peer = event.source;
      for (let i = 0; i < 6 && peer && peer !== frame.contentWindow && peer !== window; i++) peer = peer.parent;
      if (peer !== frame.contentWindow) return;
      // Only the verified dashboard window can update the browser surround.
      window.addEventListener('message', e => {
        if (e.source !== event.source || e.origin !== event.origin || e.data?.type !== 'office-theme-42') return;
        const mode = e.data.mode;
        if (mode !== 'dark' && mode !== 'light') return;
        if (e.data.restore && document.documentElement.dataset.appearance) {
          e.source.postMessage({type:'office-saved-theme-42',mode:document.documentElement.dataset.appearance}, e.origin);
          return;
        }
        paint(mode);
        try { localStorage.setItem(themeSlot, mode); } catch {}
      });
      const slot = 'office-session-29:' + endpoint;
      const channel = new MessageChannel();
      channel.port1.onmessage = ({data}) => {
        try {
          if (data.action === 'save' && /^[a-f0-9]{64}$/.test(data.token)) {
            localStorage.setItem(slot, data.token);
            navigator.storage?.persist?.().catch(() => {});
          }
          if (data.action === 'clear' && localStorage.getItem(slot) === data.token) localStorage.removeItem(slot);
          channel.port1.postMessage({id:data.id, token:localStorage.getItem(slot)});
        } catch { channel.port1.postMessage({id:data.id, failed:true}); }
      };
      event.source.postMessage('office-site-20', event.origin, [channel.port2]);
    } else if (event.data === 'office-ready-20') {
      window.removeEventListener('message', ready);
      clearTimeout(timeout);
      document.body.className = 'ready';
    }
  });
  frame.src = endpoint + '?embed=1';
  document.body.appendChild(frame);
}
