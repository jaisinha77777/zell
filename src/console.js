// Simulated deployment flow and console. Nothing here talks to a server.
import gsap from 'gsap';
import { MODELS } from './data.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function initConsole({ world, onResize }) {
  const deps = [
    { name: 'tote-picking', model: 'π0.5', gpu: 'Dedicated', status: 'Live', robots: 6 },
    { name: 'kitting-east', model: 'GR00T N1.7', gpu: 'Shared', status: 'Live', robots: 2 },
    { name: 'inspection-test', model: 'ACT', gpu: 'Shared', status: 'Asleep', robots: 0 },
  ];
  let keys = [{ name: 'Production', tail: '7f2c', made: '12 Dec' }, { name: 'Test bench', tail: 'a91e', made: '3 Dec' }];
  const log = [];

  function drawDeps() {
    $('#v-dep').innerHTML = `<table><thead><tr><th>Name</th><th>Model</th><th>Compute</th><th>Status</th><th class="n">Robots connected</th></tr></thead><tbody>${deps.map((d) => `<tr><td><b>${esc(d.name)}</b></td><td>${esc(d.model)}</td><td>${d.gpu}</td><td class="${d.status === 'Live' ? 'ok' : 'wait'}">${d.status}</td><td class="n">${d.robots}</td></tr>`).join('')}</tbody></table>`;
  }
  function drawKeys() {
    $('#v-key').innerHTML = `<table><thead><tr><th>Name</th><th>Key</th><th>Created</th><th></th></tr></thead><tbody>${keys.map((k, i) => `<tr><td><b>${k.name}</b></td><td class="mono">zelpi_••••${k.tail}</td><td>${k.made}</td><td class="n"><button class="link" type="button" data-revoke="${i}" aria-label="Revoke ${k.name}">Revoke</button></td></tr>`).join('') || '<tr><td colspan="4">No keys yet. Create one to start calling models.</td></tr>'}</tbody></table><button class="btn small" type="button" id="newkey">Create key</button>`;
  }
  $('#v-key').addEventListener('click', (e) => {
    const r = e.target.closest('[data-revoke]');
    if (r) { keys.splice(+r.dataset.revoke, 1); drawKeys(); $('#newkey').focus({ preventScroll: true }); }
    else if (e.target.id === 'newkey') { keys.push({ name: `Key ${keys.length + 1}`, tail: Math.random().toString(16).slice(2, 6), made: 'Today' }); drawKeys(); $('#newkey').focus({ preventScroll: true }); }
  });
  function drawLog() {
    $('#v-log').innerHTML = `<table><thead><tr><th>Time</th><th>Deployment</th><th>Request</th><th>Result</th><th class="n">Response</th></tr></thead><tbody>${log.map((l) => `<tr><td class="mono">${l.t}</td><td>${esc(l.d)}</td><td class="mono">POST /v1/act</td><td class="ok">200</td><td class="n">${l.ms} ms</td></tr>`).join('')}</tbody></table>`;
  }
  const base = Object.fromEntries(MODELS.map((m) => [m.name, m.latency || 180]));
  function tick(offset = 0) {
    const live = deps.filter((d) => d.status === 'Live'), d = live[Math.floor(Math.random() * live.length)];
    log.unshift({ t: new Date(Date.now() - offset).toTimeString().slice(0, 8), d: d.name, ms: Math.round((base[d.model] || 180) * (0.94 + Math.random() * 0.16)) });
    log.length = Math.min(log.length, 8);
  }
  for (let i = 8; i > 0; i--) tick(i * 900);
  setInterval(() => { if (document.hidden) return; tick(); if (!$('#v-log').hidden) { drawLog(); gsap.from('#v-log tbody tr:first-child td', { backgroundColor: '#2B2BE6', duration: 0.8 }); } }, 900);
  drawDeps(); drawKeys(); drawLog();

  const tabs = [...document.querySelectorAll('[role=tab]')];
  const pick = (t) => { tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; const v = document.getElementById(x.getAttribute('aria-controls')); v.hidden = !on; if (on) gsap.fromTo(v, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4 }); }); };
  tabs.forEach((t, i) => {
    t.onclick = () => pick(t);
    t.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); } };
  });

  /* deploy form */
  $('#modelopts').innerHTML = MODELS.map((m, i) => `<label><input type="radio" name="model" id="model-${m.id}" value="${i}" ${i ? '' : 'checked'}><span><b>${m.name}</b>${m.latency ? `${m.maker.replace('Action Chunking Transformer', 'Fast and small')}` : 'From Hugging Face'}</span></label>`).join('');
  const form = $('#deployform');
  form.addEventListener('change', () => { $('#repofield').classList.toggle('hide', form.model.value !== '3'); });
  let text = '';
  form.onsubmit = (e) => {
    e.preventDefault();
    if (form.classList.contains('running')) {                  // "Deploy another" brings the form back
      form.classList.remove('running'); $('#result').classList.add('hide'); $('#progress').innerHTML = ''; $('#godeploy').textContent = 'Deploy model';
      gsap.from('#deployform fieldset, #deployform .field', { opacity: 0, y: 20, duration: 0.4, stagger: 0.05, clearProps: 'all' }); return;
    }
    const m = MODELS[+form.model.value], custom = m.id === 'custom', repo = $('#repo').value.trim();
    const bad = custom && !/^[\w.-]+\/[\w.-]+$/.test(repo) ? 'Enter the checkpoint as team/name.' : !slug($('#dname').value) ? 'Give the deployment a name.' : '';
    const box = $('#progress');
    if (bad) { box.innerHTML = `<div>${bad}</div>`; return; }
    const name = slug($('#dname').value), btn = $('#godeploy'), dedicated = form.gpu.value === 'dedicated';
    form.classList.add('running'); btn.disabled = true; btn.textContent = 'Deploying'; $('#result').classList.add('hide'); box.innerHTML = '';
    world?.pace(0.0001);                                       // the arms wait for their model
    const steps = [custom ? `Fetch ${repo}` : `Find ${m.name}`, dedicated ? 'Reserve a GPU' : 'Join the shared pool', 'Load weights', 'Send a test request'];
    const tl = gsap.timeline({ onComplete: () => {
      const old = deps.findIndex((d) => d.name === name); if (old >= 0) deps.splice(old, 1);
      deps.unshift({ name, model: custom ? repo : m.name, gpu: dedicated ? 'Dedicated' : 'Shared', status: 'Live', robots: 1 }); drawDeps();
      text = `curl https://gateway.tryzelpi.com/v1/act/${name} \\\n  -H "Authorization: Bearer $ZELPI_KEY" \\\n  -d '{"instruction": "put the white mug in the black bin",\n       "images": {"top": "...", "left_wrist": "...", "right_wrist": "..."},\n       "state": [0.0, 0.4, ...]}'`;
      $('#snippet').textContent = text; box.innerHTML = `<div><span><b>${esc(name)}</b> is live. It is now in the console below.</span></div>`;
      $('#result').classList.remove('hide'); gsap.from('#result', { height: 0, opacity: 0, duration: 0.6, ease: 'power3.out', clearProps: 'all', onComplete: onResize });
      btn.disabled = false; btn.textContent = 'Deploy another'; world?.pace(1.35); gsap.delayedCall(5, () => world?.pace(1));
    } });
    steps.forEach((s, i) => {
      const row = document.createElement('div'), o = { v: 0 }; row.innerHTML = `<span>${esc(s)}</span><b></b>`; row.style.display = 'none'; box.appendChild(row);
      tl.call(() => { row.style.display = ''; gsap.from(row, { opacity: 0, x: -14, duration: 0.3 }); })
        .to(o, { v: 100, duration: i === 2 ? 1.6 : 0.7, ease: 'power1.inOut', onUpdate: () => { row.lastChild.textContent = o.v < 100 ? Math.round(o.v) + '%' : 'Done'; } });
    });
  };
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(text); $('#copy').textContent = 'Copied'; }
    catch { getSelection().selectAllChildren($('#snippet')); $('#copy').textContent = 'Selected, press Ctrl+C'; }
    gsap.delayedCall(1.8, () => { $('#copy').textContent = 'Copy request'; });
  };
}
