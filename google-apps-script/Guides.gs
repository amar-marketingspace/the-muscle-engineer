/**
 * THE MUSCLE ENGINEER: guide form
 * Saves everyone who opens a guide to this Google Sheet, and emails you.
 *
 * Set up:
 * 1. Make a new Google Sheet, for example "TME Guide Leads".
 * 2. In that Sheet: Extensions > Apps Script. Delete the code there and paste this file. Save.
 * 3. Choose "testRow" at the top and press Run. Allow the permissions.
 *    A test row appears in the "Guide leads" tab, and an email arrives. Delete the row after.
 * 4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy.
 * 5. Copy the Web app URL. It ends in /exec. That is the address the website needs.
 *
 * Changed this code later? Deploy > Manage deployments > pencil > New version > Deploy.
 */
var TAB = 'Guide leads';
var EMAIL_TO = 'themuscleengineer.hq@gmail.com';
var COLUMNS = ['Date', 'Name', 'Email', 'WhatsApp', 'Guide', 'Came from', 'Times opened', 'Last opened', 'Status', 'Notes'];

function doPost(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.company) return reply({ result: 'success' }); // hidden field: only bots fill it
    var lead = {
      name: clean(p.name, 100),
      email: clean(p.email, 150).toLowerCase(),
      phone: clean(p.whatsapp, 20).replace(/\D/g, ''),
      guide: clean(p.guide, 120),
      from: clean(p.from, 250) || 'direct'
    };
    if (!lead.name || !/^\S+@\S+\.\S+$/.test(lead.email) || lead.phone.length < 7 || !lead.guide) {
      return reply({ result: 'error', message: 'Missing details' });
    }
    var isNew = save(lead);
    if (isNew) {
      try { tell(lead); } catch (err) { console.error('Email not sent: ' + err); } // the lead is already saved
    }
    return reply({ result: 'success' });
  } catch (err) {
    console.error('Not saved: ' + err);
    return reply({ result: 'error', message: 'Not saved' });
  }
}

/** One row for each person and guide. If they come back, only the count and last date change. */
function save(lead) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000); // two people at once never share a row
  try {
    var sheet = getTab(), last = sheet.getLastRow(), now = new Date();
    if (last > 1) {
      var rows = sheet.getRange(2, 1, last - 1, COLUMNS.length).getValues();
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i][2]).toLowerCase() === lead.email && String(rows[i][4]) === lead.guide) {
          sheet.getRange(i + 2, 7, 1, 2).setValues([[(Number(rows[i][6]) || 1) + 1, now]]);
          return false;
        }
      }
    }
    var row = last + 1;
    if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
    sheet.getRange(row, 2, 1, 5).setNumberFormat('@'); // plain text, so nothing typed can run as a formula
    sheet.getRange(row, 1, 1, COLUMNS.length).setValues([[now, lead.name, lead.email, lead.phone, lead.guide, lead.from, 1, now, 'New', '']]);
    SpreadsheetApp.flush();
    return true;
  } finally {
    lock.releaseLock();
  }
}

function getTab() {
  var book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName(TAB);
  if (!sheet) {
    sheet = book.insertSheet(TAB);
    sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS]).setFontWeight('bold').setBackground('#E8221A').setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
    sheet.getRange('A2:A').setNumberFormat('d mmm yyyy, h:mm am/pm');
    sheet.getRange('H2:H').setNumberFormat('d mmm yyyy, h:mm am/pm');
    sheet.getRange('I2:I').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['New', 'Messaged', 'Call booked', 'Joined', 'Not now'], true).build());
  }
  return sheet;
}

function tell(lead) {
  var phone = lead.phone.length === 10 ? '91' + lead.phone : lead.phone;
  var line = function (a, b) { return '<p style="margin:6px 0"><b>' + a + ':</b> ' + safe(b) + '</p>'; };
  MailApp.sendEmail({
    to: EMAIL_TO,
    replyTo: lead.email,
    subject: 'Guide opened: ' + lead.guide + ', ' + lead.name,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">' + line('Name', lead.name) + line('Email', lead.email) +
      line('WhatsApp', lead.phone) + line('Guide', lead.guide) + line('Came from', lead.from) +
      '<p style="margin-top:18px"><a href="https://wa.me/' + phone + '" style="background:#E8221A;color:#fff;padding:11px 20px;text-decoration:none;font-weight:bold">Message on WhatsApp</a></p></div>'
  });
}

function clean(v, max) {
  var t = String(v || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t; // the quote mark keeps the Sheet from reading it as a formula
}
function safe(v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return ContentService.createTextOutput('The guide form is connected.'); }

/** Press Run on this one first. It asks for permission and adds a test row. */
function testRow() {
  var lead = { name: 'Test, please delete', email: 'test@example.com', phone: '9876543210', guide: 'Test guide', from: 'test' };
  save(lead); tell(lead);
}
