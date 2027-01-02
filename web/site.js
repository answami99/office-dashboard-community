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
      enableHindi(event.source,event.origin);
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

// TinyASR, https://github.com/dkaraush/tinyasr. Browser-only, single-threaded.
// Cache the pinned runtime and language data only. No audio is persisted.
function hindiWorker() {
  const base = 'https://raw.githubusercontent.com/dkaraush/tinyasr/82df8aaa266baacd80f54f80459028dd24e55b31/';
  async function read(path, sha) {
    const url = base + path;
    let cache, response;
    try {
      cache = await caches.open('office-tinyasr-v1');
      response = await cache.match(url);
    } catch {}
    const cached = !!response;
    response ||= await fetch(url, {credentials:'omit', referrerPolicy:'no-referrer'});
    if (!response.ok) throw Error('download');
    const bytes = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if (Array.from(hash, x=>x.toString(16).padStart(2,'0')).join('') !== sha) {
      if (cache) await cache.delete(url);
      throw Error('integrity');
    }
    if (cache && !cached) {
      try { await cache.put(url, new Response(bytes)); } catch {}
    }
    if (!path.endsWith('.gz')) return bytes;
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  let api, model, session, fixed = [], draft = [];
  const decoder = new TextDecoder();
  function alloc(bytes) {
    const ptr = api.tinyasr_alloc(bytes.byteLength);
    new Uint8Array(api.memory.buffer,ptr,bytes.byteLength).set(bytes);
    return ptr;
  }
  async function load() {
    const [wasm, hi, vad] = await Promise.all([
      read('web/tinyasr.wasm','feaf674f85b66ff80243397f3c10f103d5eef92ffae277490601ea45af2eb0e7'),
      read('models/hi-mr-ur.tzf.gz','5f537351717b1770462a9d5b5c073e02a8f861b7610afcf517f7b7127cff3840'),
      read('models/silero_vad.onnx.gz','4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13')
    ]);
    api = (await WebAssembly.instantiate(wasm,{env:{now:()=>performance.now()/1000}})).instance.exports;
    const h = alloc(new Uint8Array(hi)), v = alloc(new Uint8Array(vad)), err = api.tinyasr_alloc(512);
    model = api.tinyasr_load(h,hi.byteLength,v,vad.byteLength,err,512);
    api.tinyasr_dealloc(h,hi.byteLength);
    api.tinyasr_dealloc(v,vad.byteLength);
    if (!model) throw Error('model');
    const lang = new TextEncoder().encode('hi-Deva\0'), l = alloc(lang);
    session = api.tinyasr_session_new(model,l,api.tinyasr_clock(),4,0,err,512);
    api.tinyasr_dealloc(l,lang.length);
    api.tinyasr_dealloc(err,512);
    if (!session) throw Error('session');
    postMessage({type:'ready'});
  }
  function render(ptr, done) {
    const memory = new Uint8Array(api.memory.buffer);
    const events = JSON.parse(decoder.decode(memory.subarray(ptr,memory.indexOf(0,ptr))));
    if (!events.length && !done) return;
    for (const e of events) {
      if (e.type==='partial') draft = e.open.concat(e.tail);
      if (e.type==='replace') { fixed = e.words; draft = []; }
      if (e.type==='commit') { fixed.push(...e.words); draft = []; }
    }
    const text = fixed.concat(draft).map((w,i)=>(i&&!w.join?' ':'')+w.text).join('').trim();
    postMessage({type:done?'done':'text',text});
  }
  self.onmessage = ({data}) => {
    try {
      if (data==='end') {
        render(api.tinyasr_session_finish(session),true);
        api.tinyasr_session_free(session);
      } else {
        const ptr = alloc(new Uint8Array(data.buffer));
        render(api.tinyasr_session_push(session,ptr,data.length),false);
        api.tinyasr_dealloc(ptr,data.byteLength);
      }
    } catch { postMessage({type:'error'}); }
  };
  load().catch(()=>postMessage({type:'loadError'}));
}

// Stream mono audio to the recognizer at 16 kHz, including 44.1/48 kHz devices.
function hindiMic() {
  class HindiPCM extends AudioWorkletProcessor {
    constructor() {
      super();
      this.phase = this.sum = this.n = this.i = 0;
      this.out = new Float32Array(1280);
      this.port.onmessage = () => {
        if (this.i) this.port.postMessage(this.out.slice(0,this.i));
        this.port.postMessage('end');
        this.done = true;
      };
    }
    process(inputs) {
      if (this.done) return false;
      const input = inputs[0][0];
      if (!input) return true;
      for (const sample of input) {
        this.sum += sample;
        this.n++;
        this.phase += 16000;
        if (this.phase >= sampleRate) {
          this.phase -= sampleRate;
          this.out[this.i++] = this.sum / this.n;
          this.sum = this.n = 0;
          if (this.i===this.out.length) {
            this.port.postMessage(this.out);
            this.i = 0;
          }
        }
      }
      return true;
    }
  }
  registerProcessor('hindi-pcm',HindiPCM);
}

// The top-level Pages document owns the microphone. Only the authenticated
// dashboard frame can request dictation, over a fresh private reply channel.
function enableHindi(peer, origin) {
  let cancelCurrent;
  const source = f=>URL.createObjectURL(new Blob(['('+f.toString()+')()'],{type:'text/javascript'}));
  window.addEventListener('message', e=>{
    if (e.source!==peer || e.origin!==origin || e.data!=='office-hindi-mic' || !e.ports[0]) return;
    cancelCurrent?.();
    const port = e.ports[0];
    if (document.hidden || !navigator.mediaDevices?.getUserMedia || !window.AudioContext ||
        !window.AudioWorkletNode || !window.DecompressionStream || !window.WebAssembly) {
      port.postMessage({type:'unsupported'}); port.close(); return;
    }
    let ctx, worker, stream, node, timer, closed=false, finishing=false;
    const send = type=>port.postMessage({type});
    function release() {
      stream?.getTracks().forEach(t=>t.stop());
      node?.disconnect();
      if (ctx && ctx.state!=='closed') ctx.close().catch(()=>{});
    }
    function close(reason) {
      if (closed) return;
      closed=true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',cancel);
      release();
      worker?.terminate();
      if (reason) send(reason);
      port.close();
      cancelCurrent=null;
    }
    function cancel() { close('cancel'); }
    function visibility() { if (document.hidden) cancel(); }
    function stop() {
      if (closed || finishing) return;
      if (!node) return cancel();
      finishing=true;
      send('finishing');
      clearTimeout(timer);
      timer=setTimeout(()=>close('error'),30000);
      node.port.postMessage('flush');
      stream.getTracks().forEach(t=>t.stop());
    }
    cancelCurrent=cancel;
    port.onmessage=({data})=>data==='stop'?stop():cancel();
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',cancel);
    send('loading');
    timer=setTimeout(()=>close('loadError'),180000);
    async function listen() {
      clearTimeout(timer);
      timer=setTimeout(()=>close('micError'),60000);
      send('permission');
      try {
        const media=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1},video:false});
        if (closed) { media.getTracks().forEach(t=>t.stop()); return; }
        stream=media;
        stream.getAudioTracks()[0].onended=stop;
        await ctx.resume();
        const url=source(hindiMic);
        try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
        if (closed) return;
        node=new AudioWorkletNode(ctx,'hindi-pcm',{channelCount:1,channelCountMode:'explicit'});
        node.onprocessorerror=()=>close('micError');
        node.port.onmessage=({data})=>{
          if (closed) return;
          if (data==='end') { release(); worker.postMessage('end'); }
          else worker.postMessage(data,[data.buffer]);
        };
        ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination);
        clearTimeout(timer);
        timer=setTimeout(stop,300000);
        send('listening');
      } catch (err) { close(err.name==='NotAllowedError'?'denied':'micError'); }
    }
    try {
      ctx=new AudioContext();
      ctx.resume().catch(()=>close('micError'));
      const url=source(hindiWorker);
      try { worker=new Worker(url); } finally { URL.revokeObjectURL(url); }
      worker.onerror=()=>close('loadError');
      worker.onmessage=({data})=>{
        if (closed) return;
        if (data.type==='ready') return listen();
        port.postMessage(data);
        if (data.type!=='text') close();
      };
    } catch { close('unsupported'); }
  });
}
