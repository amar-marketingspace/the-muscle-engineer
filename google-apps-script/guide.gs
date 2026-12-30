/**
 * THE MUSCLE ENGINEER: guide form (file 1 of 2, name it "guide")
 * Saves everyone who opens a guide to this Google Sheet, and emails you when someone new comes in.
 *
 * Tabs it makes: Leads (one row per person), Opens (one row per guide opened), Summary (counts, from the design file).
 * It also hands out the key that opens each locked guide, only after the form is filled in.
 * New guides need no change here. They appear by themselves the first time someone opens them.
 *
 * Set up:
 * 1. Make a new Google Sheet, for example "TME guide readers". Open Extensions > Apps Script.
 * 2. Paste this file in "guide" and the second file in "design". Save both.
 * 3. Run "setup" once and allow the permissions. It makes the tabs and styles them.
 * 4. Run "testLead" once. A test person appears in Leads, and an email arrives.
 *    To remove it later, use the menu in the Sheet: Guide readers > Delete rows marked Test.
 * 5. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy.
 * 6. Copy the Web app URL. It ends in /exec. That is the address the website needs.
 *
 * Changed this file later? Deploy > Manage deployments > pencil > New version > Deploy.
 */

const TZ = 'Asia/Kolkata';
const EMAIL_TO = 'themuscleengineer.hq@gmail.com';
const LEADS = ['Lead ID', 'First seen', 'Name', 'Email', 'WhatsApp', 'Chat', 'New guide emails', 'Agreed on', 'First guide',
  'Source', 'Medium', 'Campaign', 'Guides opened', 'Last opened', 'Status', 'Follow up on', 'Notes'];
const OPENS = ['Date', 'Lead ID', 'Email', 'Guide', 'How', 'Source', 'Medium', 'Campaign', 'Content'];
const STATUS = ['New', 'Messaged', 'Call booked', 'Client', 'Not a fit', 'Test'];
/** Throwaway inboxes. */
const THROWAWAY = ['mailinator.com', 'yopmail.com', '10minutemail.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org',
  'sharklasers.com', 'grr.la', 'temp-mail.org', 'getnada.com', 'dispostable.com', 'maildrop.cc', 'throwawaymail.com', 'trashmail.com',
  'fakeinbox.com', 'mintemail.com', 'mohmal.com', 'emailondeck.com'];

/** Run this once. Running it again is safe: it never deletes people or changes the secret. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TZ);
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  const leads = tab_(ss, 'Leads', LEADS);
  tab_(ss, 'Opens', OPENS);
  leads.getRange('O2:O').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).build());
  leads.getRange('P2:P').setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setHelpText('Double-click to pick a date').build());
  design();
}

/** Opening the address in a browser shows this, so you can check that it works. */
function doGet() {
  const ready = !!PropertiesService.getScriptProperties().getProperty('SECRET');
  return out_({ ok: ready, message: ready ? 'The guide form is working, with locked guides.' : 'Run setup first.' });
}

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    const guide = String(p.guide || '').toLowerCase();
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(guide) || guide.length > 60) return fail_('guide');
    if (p.action === 'open') return open_(p, guide);
    if (p.action === 'unlock') return unlock_(p, guide);
    return fail_('action');
  } catch (err) {
    console.error(err);
    return fail_('server');
  }
}

/** Someone sent the form. */
function unlock_(p, guide) {
  if (p.company) return fail_('spam');                         // hidden box that only bots fill in
  if (!(Number(p.seconds) >= 2)) return fail_('spam');         // filled in faster than a person can
  const name = clean_(p.name, 80), email = clean_(p.email, 120).toLowerCase();
  const code = clean_(p.code, 6).replace(/\D/g, ''), digits = clean_(p.phone, 24).replace(/\D/g, '');
  if (name && (name.length < 2 || !/[a-z\u00C0-\uFFFF]/i.test(name))) return fail_('name');   // name and number are optional
  if (!/^[^\s@<>"',;]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(email)) return fail_('email');
  if (digits && (code === '91' ? !/^[6-9]\d{9}$/.test(digits) : (code + digits).length < 7 || (code + digits).length > 15)) return fail_('phone');
  const domain = email.split('@')[1];
  if (THROWAWAY.includes(domain)) return fail_('email');
  if (busy_('m' + email, 10)) return fail_('busy');
  if (!takesMail_(domain)) return fail_('email');

  const yes = p.alerts === 'Yes', now = new Date(), full = digits ? code + digits : '';
  let id, fresh = false;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);                                        // two people at once never share a row
  try {
    const sh = sheet_('Leads');
    let row = find_(sh, 4, email);
    if (row) {                                                 // known person: fill gaps, never overwrite
      const v = sh.getRange(row, 1, 1, LEADS.length).getValues()[0];
      id = v[0];
      if (!v[2] && name) sh.getRange(row, 3).setValue(safe_(name));
      if (!v[4] && full) sh.getRange(row, 5, 1, 2).setValues([[phone_(code, digits), chat_(full)]]);
      if (yes && v[6] !== 'Yes') sh.getRange(row, 7, 1, 2).setValues([['Yes', now]]);
    } else {
      id = Utilities.getUuid(); fresh = true;
      sh.appendRow([id, now, safe_(name), safe_(email), full ? phone_(code, digits) : '', full ? chat_(full) : '', yes ? 'Yes' : 'No', yes ? now : '', guide,
        safe_(clean_(p.source, 60)), safe_(clean_(p.medium, 60)), safe_(clean_(p.campaign, 80)), 0, now, p.source === 'test' ? 'Test' : 'New', '', '']);
      row = sh.getLastRow();
    }
    logOpen_(sh, row, id, email, guide, 'Form', p, now);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  if (fresh) {
    try { tell_({ name, email, full, guide, from: [p.source, p.medium, p.campaign, p.content].map(x => clean_(x, 80)).filter(Boolean).join(' / ') }); }
    catch (err) { console.error('Email not sent: ' + err); }   // the person is already saved
  }
  return out_({ ok: true, pass: id + '.' + sign_('pass:' + id), key: key_(guide) });
}

/** Someone who already filled in the form opens a guide again, or opens another one. */
function open_(p, guide) {
  const [id, sig] = String(p.pass || '').split('.');
  if (!id || !sig || sig !== sign_('pass:' + id)) return fail_('pass');
  if (busy_('p' + id, 60)) return fail_('busy');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_('Leads'), row = find_(sh, 1, id);
    if (!row) return fail_('pass');                            // you deleted this person, so they see the form again
    logOpen_(sh, row, id, sh.getRange(row, 4).getValue(), guide, 'Returning', p, new Date());
    return out_({ ok: true, key: key_(guide) });
  } finally { lock.releaseLock(); }
}

function logOpen_(sh, row, id, email, guide, how, p, now) {
  sheet_('Opens').appendRow([now, id, safe_(String(email)), guide, how, safe_(clean_(p.source, 60)), safe_(clean_(p.medium, 60)),
    safe_(clean_(p.campaign, 80)), safe_(clean_(p.content, 80))]);
  sh.getRange(row, 13, 1, 2).setValues([[Number(sh.getRange(row, 13).getValue() || 0) + 1, now]]);
}

/** The email you get for each new person. */
function tell_(x) {
  const nice = x.guide.charAt(0).toUpperCase() + x.guide.slice(1).replace(/-/g, ' '), who = x.name || x.email, first = x.name.split(' ')[0];
  const line = (a, b) => '<tr><td style="padding:9px 16px 9px 0;color:#6b6b6b">' + a + '</td><td style="padding:9px 0;font-weight:bold">' + html_(b) + '</td></tr>';
  const text = 'Hi' + (first ? ' ' + first : '') + ', this is The Muscle Engineer. You opened our guide, ' + nice + '. How is it going so far?';
  MailApp.sendEmail({
    to: EMAIL_TO, replyTo: x.email, name: 'The Muscle Engineer guides', subject: 'New guide reader: ' + who + ', ' + nice,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;color:#0D0D0D;max-width:520px"><div style="background:#0D0D0D;color:#fff;border-top:5px solid #E8221A;padding:18px 22px;font-size:20px;font-weight:bold">New guide reader</div>' +
      '<div style="padding:14px 22px 24px;border:1px solid #e3e1dc;border-top:0"><table style="border-collapse:collapse;font-size:15px">' + line('Name', x.name || 'Not given') + line('WhatsApp', x.full ? '+' + x.full : 'Not given') + line('Email', x.email) + line('Guide', nice) + line('Came from', x.from || 'direct') + '</table>' +
      (x.full ? '<p style="margin:18px 0 0"><a href="https://wa.me/' + x.full + '?text=' + encodeURIComponent(text) + '" style="display:inline-block;background:#E8221A;color:#fff;padding:12px 22px;text-decoration:none;font-weight:bold">Message ' + html_(first || 'them') + ' on WhatsApp</a></p>' : '<p style="margin:18px 0 0">No WhatsApp number. Reply to this email to write to them.</p>') + '</div></div>'
  });
}

/** Adds one test person, so you can see the row and the email. */
function testLead() {
  const r = JSON.parse(unlock_({ name: 'Test person', email: Session.getEffectiveUser().getEmail() || EMAIL_TO, code: '91', phone: '9876543210', seconds: '9',
    source: 'test', medium: 'dm', campaign: 'day-01', content: 'test' }, 'four-levers-checklist').getContent());
  if (!r.ok) throw new Error('The test did not go through: ' + r.why);
  const sh = sheet_('Leads');
  sh.getRange(find_(sh, 1, r.pass.split('.')[0]), 15).setValue('Test');
}

/* ---------- helpers ---------- */
/** Each guide has its own key, worked out from SECRET. Never change or delete SECRET: every locked guide would stop opening. */
function key_(guide) {
  const s = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!s) throw new Error('Run setup first');
  return Utilities.base64Encode(Utilities.computeHmacSha256Signature('guide:' + guide, s));
}
function sign_(text) {
  const s = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!s) throw new Error('Run setup first');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, s)).replace(/=+$/, '');
}
function sheet_(name) {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!s) throw new Error('Run setup first');
  return s;
}
function tab_(ss, name, head) {
  const s = ss.getSheetByName(name) || ss.insertSheet(name);
  s.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  s.setFrozenRows(1);
  return s;
}
function find_(sh, col, text) {
  if (sh.getLastRow() < 2) return 0;
  const c = sh.getRange(2, col, sh.getLastRow() - 1, 1).createTextFinder(text).matchEntireCell(true).findNext();
  return c ? c.getRow() : 0;
}
function clean_(v, max) { return String(v || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
/** Keeps +91 as text, and stops anything typed in the form from running as a formula. */
function safe_(v) { return /^[=+\-@']/.test(v) ? "'" + v : v; }
function phone_(code, digits) { return "'+" + (code ? code + ' ' : '') + digits; }
/** Only digits go in here, so the link is safe. */
function chat_(full) { return '=HYPERLINK("https://wa.me/' + full.replace(/\D/g, '') + '","Open chat")'; }
function html_(v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

/** Too many tries by the same person within 10 minutes. */
function busy_(who, max) {
  const c = CacheService.getScriptCache(), k = 'n:' + Utilities.base64EncodeWebSafe(who).slice(0, 200), n = Number(c.get(k) || 0) + 1;
  c.put(k, String(n), 600);
  return n > max;
}

/** Asks Google's public DNS if the part after @ can receive email. Only that part is sent. If the check fails, the person gets in. */
function takesMail_(domain) {
  const c = CacheService.getScriptCache(), k = 'mx:' + domain, had = c.get(k);
  if (had) return had === 'y';
  let ok = true;
  try {
    const ask = t => JSON.parse(UrlFetchApp.fetch('https://dns.google/resolve?type=' + t + '&name=' + encodeURIComponent(domain), { muteHttpExceptions: true }).getContentText());
    const mx = ask('MX');
    if (mx.Status === 3) ok = false;                           // the domain does not exist
    else if (mx.Status === 0) {
      const list = (mx.Answer || []).filter(a => a.type === 15);
      if (list.length) ok = list.some(a => !/^\d+\s+\.$/.test(a.data));
      else ok = (ask('A').Answer || []).length > 0;
    }
  } catch (err) { return true; }
  c.put(k, ok ? 'y' : 'n', 21600);
  return ok;
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(why) { return out_({ ok: false, why: why }); }
