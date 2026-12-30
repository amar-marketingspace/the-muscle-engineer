#!/usr/bin/env node
/* Locks the free guides. Everything after step 1 is kept in guides/<guide>/more.txt, encrypted (AES-GCM, one key per guide).
   The keys come from the guide form's Google script. No key or readable guide text is kept in this repository.
     node scripts/guidelock.js lock <guide>   more.html -> more.txt, then checks it opens again. Delete more.html afterwards
     node scripts/guidelock.js open <guide>   more.txt -> more.html, to edit it. more.html is ignored by git
     node scripts/guidelock.js check          fails if a guide isn't locked. RUN BEFORE EVERY PUSH
   <guide> is the folder name, or "all". lock and open need GUIDE_TEST_EMAIL=<an address of the business>.
   They add one line per guide to the Opens tab, under a person marked Test. Offline tests: GUIDE_KEYS=<file.json {guide: key}>. */
const fs = require('fs'), path = require('path'), { webcrypto: W } = require('crypto'), { execSync } = require('child_process');
const ROOT = path.resolve(process.env.GUIDE_ROOT || path.join(__dirname, '../guides')), [cmd, which] = process.argv.slice(2);
const all = fs.readdirSync(ROOT).filter(d => fs.existsSync(`${ROOT}/${d}/index.html`));
const key = async g => {
  if (process.env.GUIDE_KEYS) return JSON.parse(fs.readFileSync(process.env.GUIDE_KEYS))[g];
  if (!process.env.GUIDE_TEST_EMAIL) throw new Error('Set GUIDE_TEST_EMAIL first');
  const API = fs.readFileSync(`${ROOT}/guides.js`, 'utf8').match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/)[0];
  const r = await (await fetch(API, { method: 'POST', body: new URLSearchParams({ action: 'unlock', guide: g, name: 'Test', email: process.env.GUIDE_TEST_EMAIL, seconds: '9', alerts: 'No', source: 'test' }) })).json();
  if (!r.ok) throw new Error(`The guide form script answered "${r.why}"`);
  if (!r.key) throw new Error('The script gave no key. Is the new version deployed?');
  return r.key;
};
const unlock = async (k, text) => { const b = Buffer.from(text.trim(), 'base64'); return Buffer.from(await W.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12))); };
(async () => {
  if (!['lock', 'open', 'check'].includes(cmd) || (cmd !== 'check' && which !== 'all' && !all.includes(which))) throw new Error('Use: lock <guide>, open <guide> or check');
  let bad = 0;
  for (const g of cmd === 'check' || which === 'all' ? all : [which]) {
    const html = `${ROOT}/${g}/more.html`, txt = `${ROOT}/${g}/more.txt`;
    if (cmd === 'check') {
      const tracked = execSync(`git ls-files "${html}"`, { cwd: ROOT }).toString().trim();
      const ok = fs.existsSync(txt) && /^[A-Za-z0-9+/=\s]+$/.test(fs.readFileSync(txt, 'utf8')) && !tracked;
      console.log(ok ? 'locked ' : 'OPEN   ', g); if (!ok) bad++; continue;
    }
    const k = await W.subtle.importKey('raw', Buffer.from(await key(g), 'base64'), 'AES-GCM', false, ['encrypt', 'decrypt']);
    if (cmd === 'open') { fs.writeFileSync(html, await unlock(k, fs.readFileSync(txt, 'utf8'))); console.log('opened', g); continue; }
    const plain = fs.readFileSync(html), iv = W.getRandomValues(new Uint8Array(12));
    const out = Buffer.concat([iv, Buffer.from(await W.subtle.encrypt({ name: 'AES-GCM', iv }, k, plain))]).toString('base64');
    if (!(await unlock(k, out)).equals(plain)) throw new Error('Check failed for ' + g);
    fs.writeFileSync(txt, out + '\n'); console.log('locked', g);
  }
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
