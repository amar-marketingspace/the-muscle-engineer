/**
 * THE MUSCLE ENGINEER: look of the guide readers sheet (file 2 of 2, name it "design")
 * "setup" in the guide file runs this for you. Run "design" again any time to refresh the look.
 * It rebuilds the Summary tab and styles Leads and Opens. It never changes your people.
 * The website form is not affected, so you don't need to deploy again after a change here.
 */
const LOOK = { ink: '#0D0D0D', red: '#E8221A', deep: '#B3170F', blush: '#FDE9E7', paper: '#F8F8F6', line: '#E3E1DC', soft: '#6B6B6B', font: 'Inter', head: 'Bebas Neue' };

/** Runs by itself each time you open the Sheet: adds the menu and tidies the dates of new rows. */
function onOpen() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!right_(ss)) return;
  SpreadsheetApp.getUi().createMenu('Guide readers')
    .addItem('Refresh the look', 'design')
    .addItem('Delete rows marked Test', 'deleteTests')
    .addToUi();
  dates_(ss);
}

function design() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!right_(ss)) throw new Error('This is not the guide readers sheet: "' + ss.getName() + '". Nothing was changed. If it is a new sheet, run "setup" first.');
  ss.setSpreadsheetLocale('en_IN');
  lookLeads_(ss);
  lookOpens_(ss);
  lookSummary_(ss);
  dates_(ss);
}

/** Only the guide readers sheet has these two tabs with these columns. */
function right_(ss) {
  const l = ss.getSheetByName('Leads'), o = ss.getSheetByName('Opens');
  return !!l && !!o && l.getRange('A1').getValue() === 'Lead ID' && o.getRange('B1').getValue() === 'Lead ID';
}

function dates_(ss) {
  const day = 'd mmm yyyy, h:mm am/pm', l = ss.getSheetByName('Leads');
  ['B2:B', 'H2:H', 'N2:N'].forEach(r => l.getRange(r).setNumberFormat(day));
  l.getRange('P2:P').setNumberFormat('d mmm yyyy');
  ss.getSheetByName('Opens').getRange('A2:A').setNumberFormat(day);
}

/** Shared look of the two lists. */
function list_(s, widths) {
  const cols = widths.length, rows = s.getMaxRows();
  s.getBandings().forEach(b => b.remove());
  s.setFrozenRows(1);
  s.setHiddenGridlines(true).setRowHeight(1, 42);
  s.getRange(1, 1, rows, cols).setFontFamily(LOOK.font).setFontSize(10).setFontColor(LOOK.ink)
    .setVerticalAlignment('middle').setHorizontalAlignment('left').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP)
    .setBorder(null, null, null, null, null, true, LOOK.line, SpreadsheetApp.BorderStyle.SOLID);
  s.getRange(1, 1, 1, cols).setBackground(LOOK.ink).setFontColor('#FFFFFF').setFontWeight('bold')
    .setBorder(null, null, true, null, null, null, LOOK.red, SpreadsheetApp.BorderStyle.SOLID_THICK);
  s.setRowHeights(2, rows - 1, 32);
  widths.forEach((w, i) => s.setColumnWidth(i + 1, w));
  s.getRange(2, 1, rows - 1, 1).setFontColor(LOOK.soft);
}

function lookLeads_(ss) {
  const s = ss.getSheetByName('Leads');
  list_(s, [80, 170, 160, 240, 150, 95, 135, 170, 200, 110, 100, 130, 115, 170, 125, 120, 300]);
  s.setTabColor(LOOK.red);
  s.getRange('C2:C').setFontWeight('bold');
  s.getRange('F2:F').setFontColor(LOOK.deep).setFontWeight('bold');
  s.getRange('M2:M').setHorizontalAlignment('center');
  s.getRange('Q2:Q').setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  const rule = (range, text, back, front) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text)
    .setBackground(back).setFontColor(front).setRanges([s.getRange(range)]).build();
  s.setConditionalFormatRules([
    rule('O2:O', 'New', LOOK.red, '#FFFFFF'), rule('O2:O', 'Messaged', LOOK.blush, LOOK.deep), rule('O2:O', 'Call booked', LOOK.ink, '#FFFFFF'),
    rule('O2:O', 'Client', '#DDF1E4', '#17603A'), rule('O2:O', 'Not a fit', '#EDECE8', LOOK.soft), rule('O2:O', 'Test', '#EDECE8', LOOK.soft),
    rule('G2:G', 'Yes', '#DDF1E4', '#17603A'),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=AND($P2<>"",$P2<=TODAY(),$O2<>"Client",$O2<>"Not a fit",$O2<>"Test")')
      .setBackground(LOOK.blush).setFontColor(LOOK.deep).setBold(true).setRanges([s.getRange('P2:P')]).build()]);
}

function lookOpens_(ss) {
  const s = ss.getSheetByName('Opens');
  list_(s, [170, 80, 240, 200, 100, 110, 100, 130, 180]);
  s.setTabColor(LOOK.ink);
}

function lookSummary_(ss) {
  const s = ss.getSheetByName('Summary') || ss.insertSheet('Summary', 0);
  s.getCharts().forEach(c => s.removeChart(c));
  s.clear();
  s.setHiddenGridlines(true).setTabColor(LOOK.ink);
  [24, 165, 165, 24, 165, 165, 24, 165, 165, 24].forEach((w, i) => s.setColumnWidth(i + 1, w));
  s.getRange('A1:J45').setFontFamily(LOOK.font).setFontSize(10).setFontColor(LOOK.ink).setVerticalAlignment('middle');

  // title band
  s.getRange('A1:J2').setBackground(LOOK.ink);
  s.getRange('A2:J2').setBorder(null, null, true, null, null, null, LOOK.red, SpreadsheetApp.BorderStyle.SOLID_THICK);
  s.setRowHeight(1, 52).setRowHeight(2, 32).setRowHeight(3, 22);
  s.getRange('B1').setValue('GUIDE READERS').setFontFamily(LOOK.head).setFontSize(28).setFontColor('#FFFFFF');
  s.getRange('B2').setValue('Who opened the guides, and what brought them').setFontColor('#C9C9C6').setVerticalAlignment('top');

  // six numbers
  s.setRowHeight(4, 56).setRowHeight(5, 28).setRowHeight(6, 24);
  [['B', 'People', '=COUNTA(Leads!A2:A)-COUNTIF(Leads!O2:O,"Test")'],
   ['C', 'New in the last 7 days', '=COUNTIFS(Leads!B2:B,">="&(NOW()-7),Leads!O2:O,"<>Test")'],
   ['E', 'Still to message', '=COUNTIF(Leads!O2:O,"New")'],
   ['F', 'Follow-ups due', '=COUNTIFS(Leads!P2:P,">0",Leads!P2:P,"<="&TODAY(),Leads!O2:O,"<>Client",Leads!O2:O,"<>Not a fit",Leads!O2:O,"<>Test")'],
   ['H', 'Became clients', '=COUNTIF(Leads!O2:O,"Client")'],
   ['I', 'Want new guide emails', '=COUNTIFS(Leads!G2:G,"Yes",Leads!O2:O,"<>Test")']].forEach(([c, label, sum], i) => {
    const hot = c === 'E' || c === 'F';
    s.getRange(c + '4').setFormula(sum).setNumberFormat('0').setFontFamily(LOOK.head).setFontSize(34).setFontColor(hot ? LOOK.deep : LOOK.ink);
    s.getRange(c + '5').setValue(label).setFontColor(LOOK.soft).setVerticalAlignment('top');
    s.getRange(c + '4:' + c + '5').setBackground(hot ? LOOK.blush : LOOK.paper).setHorizontalAlignment('center');
    s.getRange(c + '4').setBorder(true, null, null, null, null, null, hot ? LOOK.red : LOOK.ink, SpreadsheetApp.BorderStyle.SOLID_THICK);
  });

  // lists
  const table = (a, b, row, title, sum) => {
    s.getRange(a + row).setValue(title).setFontSize(13).setFontWeight('bold');
    s.getRange(a + (row + 1)).setFormula(sum);
    s.getRange(a + (row + 1) + ':' + b + (row + 1)).setFontWeight('bold').setFontColor(LOOK.soft)
      .setBorder(null, null, true, null, null, null, LOOK.ink, SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
    s.getRange(a + (row + 2) + ':' + b + (row + 11)).setBorder(null, null, null, null, null, true, LOOK.line, SpreadsheetApp.BorderStyle.SOLID);
    s.getRange(b + (row + 1) + ':' + b + (row + 11)).setHorizontalAlignment('right');
  };
  const nice = r => 'ARRAYFORMULA(UPPER(LEFT(' + r + ',1))&SUBSTITUTE(MID(' + r + ',2,80),"-"," "))';
  const count = (test, data, col, one, two) => '=IF(COUNTA(' + test + ')=0,"Nothing yet",QUERY(' + data + ',"select ' + col + ', count(' + col + ') where ' + col +
    ' <> \'\' group by ' + col + ' order by count(' + col + ') desc limit 10 label ' + col + ' \'' + one + '\', count(' + col + ') \'' + two + '\'",0))';
  table('B', 'C', 7, 'Most opened guides', count('Opens!D2:D', nice('Opens!D2:D'), 'Col1', 'Guide', 'Times opened'));
  table('E', 'F', 7, 'Guides that bring new people', count('Leads!I2:I', nice('Leads!I2:I'), 'Col1', 'First guide', 'People'));
  table('H', 'I', 7, 'Where they come from', count('Leads!J2:J', 'Leads!J2:J', 'J', 'Source', 'People'));
  table('H', 'I', 21, 'Posts that brought them', count('Leads!L2:L', 'Leads!L2:L', 'L', 'Post', 'People'));
  s.setRowHeights(7, 1, 36).setRowHeights(8, 13, 26).setRowHeights(21, 1, 36).setRowHeights(22, 12, 26);

  s.insertChart(s.newChart().asBarChart().addRange(s.getRange('B8:C18')).setNumHeaders(1).setTitle('Times each guide was opened')
    .setColors([LOOK.red]).setLegendPosition(Charts.Position.NONE).setPosition(21, 2, 0, 0)
    .setOption('width', 680).setOption('height', 340).setOption('fontName', LOOK.font).build());
  ss.setActiveSheet(s);
}

/** Deletes people whose Status is Test, and their opens. Asks first. */
function deleteTests() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi(), leads = ss.getSheetByName('Leads'), opens = ss.getSheetByName('Opens');
  const read = () => { const n = leads.getLastRow() - 1; return (n > 0 ? leads.getRange(2, 1, n, 15).getValues() : []).filter(r => r[14] === 'Test' && r[0]); };
  const tests = read();
  if (!tests.length) { ui.alert('No one has the status Test. Set it in the Status column first.'); return; }
  if (ui.alert('Delete these test rows?', tests.map(r => r[2] + ', ' + r[3]).join('\n') + '\n\nTheir rows in Opens go too.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const form = LockService.getScriptLock();
  form.waitLock(20000);                                        // wait if someone is sending the form right now
  try {
    const ids = tests.map(r => r[0]);
    [leads, opens].forEach((s, i) => {
      const col = i ? 2 : 1, m = s.getLastRow() - 1;
      if (m < 1) return;
      const v = s.getRange(2, col, m, 1).getValues();
      if (s.getMaxRows() - 1 <= v.filter(r => ids.includes(r[0])).length) s.insertRowsAfter(s.getMaxRows(), 50); // a Sheet can't lose its last free row
      for (let k = v.length - 1; k >= 0; k--) if (ids.includes(v[k][0])) s.deleteRow(k + 2);
    });
  } finally { form.releaseLock(); }
}
