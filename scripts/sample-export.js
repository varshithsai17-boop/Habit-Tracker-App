/**
 * Financial-statement-style Excel export — 9 sheets.
 * Run: node scripts/sample-export.js
 * Output: tracker-sample-export.xlsx
 */

const ExcelJS = require('exceljs');
const path    = require('path');

// ─── Palette ──────────────────────────────────────────────────────────────────
const NAVY      = '0D1B2A';
const NAVY2     = '1E3A5F';
const WHITE     = 'FFFFFF';
const ROW_ALT   = 'F2F4F7';
const SECT_BG   = 'E8ECF2';
const GREEN_BG  = 'E6F9ED';  GREEN_FG = '1B5E20';
const RED_BG    = 'FDECEA';  RED_FG   = 'B71C1C';
const AMBER_BG  = 'FFF8E1';  AMBER_FG = 'B45309';
const BORDER    = 'C8CFD8';

const TAB = {
  fitness: '0047AB',
  nofap:   '5B21B6',
  diet:    '15803D',
  gmat:    'B45309',
  dash:    '0D1B2A',
};

// ─── Low-level cell helpers ───────────────────────────────────────────────────
function fill(argb)   { return { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + argb } }; }
function fnt(opts={}) { return { name: 'Calibri', size: 10, ...opts }; }
function border(style='thin') {
  const s = { style, color: { argb: 'FF' + BORDER } };
  return { top: s, bottom: s, left: s, right: s };
}
function hBorder() {
  return { bottom: { style: 'thin', color: { argb: 'FF' + BORDER } } };
}

// Apply a navy section-title row (merged across ncols columns)
function sectionTitle(ws, text, ncols, rowNum) {
  ws.mergeCells(rowNum, 1, rowNum, ncols);
  const cell = ws.getCell(rowNum, 1);
  cell.value     = text.toUpperCase();
  cell.fill      = fill(NAVY2);
  cell.font      = fnt({ bold: true, color: { argb: 'FFFFFFFF' }, size: 10, italic: false });
  cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(rowNum).height = 20;
}

// Apply a column-header row
function headerRow(ws, cols, color = NAVY) {
  const row = ws.addRow(cols.map(c => c.label));
  row.eachCell({ includeEmpty: true }, cell => {
    cell.fill      = fill(color);
    cell.font      = fnt({ bold: true, color: { argb: 'FFFFFFFF' }, size: 10 });
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: false };
    cell.border    = border();
  });
  row.height = 20;
  return row;
}

// Style a data row
function dataRow(ws, rowNum, isAlt = false, overrideBg = null) {
  const row = ws.getRow(rowNum);
  const bg  = overrideBg || (isAlt ? ROW_ALT : WHITE);
  row.eachCell({ includeEmpty: true }, cell => {
    if (!cell.fill || cell.fill.fgColor?.argb === 'FF000000') {
      cell.fill = fill(bg);
    }
    if (!cell.font?.bold) cell.font = fnt();
    cell.border    = hBorder();
    cell.alignment = cell.alignment || { vertical: 'middle' };
  });
  row.height = 18;
}

// KV stat row: label in col 1, value in col 2
function kvRow(ws, label, value, rowNum, valueColor = null) {
  const lc = ws.getCell(rowNum, 1);
  const vc = ws.getCell(rowNum, 2);
  lc.value = label;
  vc.value = value;
  lc.fill  = fill(SECT_BG);
  vc.fill  = fill(WHITE);
  lc.font  = fnt({ color: { argb: 'FF444444' } });
  vc.font  = fnt({ bold: true, color: { argb: 'FF' + (valueColor || NAVY) } });
  lc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  vc.alignment = { vertical: 'middle', horizontal: 'right', indent: 1 };
  lc.border = hBorder();
  vc.border = hBorder();
  ws.getRow(rowNum).height = 18;
}

function spacer(ws) { ws.addRow([]); }

// ─── Fake data ────────────────────────────────────────────────────────────────
function fakeDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}
function rnd(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function rndf(min, max, dec = 1) { return parseFloat((Math.random() * (max - min) + min).toFixed(dec)); }

const WORKOUT_TYPES = ['Push', 'Pull', 'Legs', 'Cardio', 'Core', 'Mobility'];
const GMAT_CATS     = ['Quant', 'Verbal', 'DI', 'IR'];
const MEAL_NAMES    = ['Oats & Eggs', 'Grilled Chicken Bowl', 'Protein Shake', 'Rice & Dal', 'Paneer Wrap', 'Salad Bowl', 'Greek Yogurt'];
const NOFAP_TAGS    = ['Boredom', 'Stress', 'Fatigue', 'Discipline', 'Focused'];
const FITNESS_TAGS  = ['High Intensity', 'Low Intensity', 'Morning', 'Evening', 'Fasted'];

// 60 days of fitness
const fitnessData = Array.from({ length: 60 }, (_, i) => {
  const isRest = [1,4,8,11,15,18,22,25,29,32,36,39,43,46,50,53,57].includes(i);
  const wts    = isRest ? [] : WORKOUT_TYPES.sort(() => Math.random()-0.5).slice(0, rnd(1,2));
  return {
    date:    fakeDate(59 - i),
    rest:    isRest,
    workouts: wts,
    tags:    isRest ? '' : FITNESS_TAGS[i % FITNESS_TAGS.length],
    remarks: isRest ? 'Recovery day' : '',
  };
});

// 60 days of nofap
const nofapData = Array.from({ length: 60 }, (_, i) => {
  const count = [4,9,16,23,31,38,45,52].includes(i) ? rnd(1,2) : 0;
  return {
    date:  fakeDate(59 - i),
    count,
    tags:  count > 0 ? NOFAP_TAGS[rnd(0,1)] : NOFAP_TAGS[rnd(2,4)],
  };
});

// 60 days of diet
const dietData = Array.from({ length: 60 }, (_, i) => {
  const cal  = rnd(1900, 2900);
  const prot = Math.round(cal * 0.30 / 4);
  const carb = Math.round(cal * 0.45 / 4);
  const fat  = Math.round(cal * 0.25 / 9);
  const nm   = rnd(3, 5);
  const picked = [...MEAL_NAMES].sort(() => Math.random()-0.5).slice(0, nm);
  return {
    date:    fakeDate(59 - i),
    cal, prot, carb, fat,
    water:   rnd(2000, 3500),
    mealCount: nm,
    mealNames: picked.join(', '),
  };
});

// 60 days of GMAT
const gmatData = Array.from({ length: 60 }, (_, i) => {
  const studied = [6,13,20,27,34,41,48,55].includes(i) ? false : true;
  const hours   = studied ? rndf(0.5, 4.5) : 0;
  const cats    = studied ? GMAT_CATS.sort(() => Math.random()-0.5).slice(0, rnd(1,2)) : [];
  let rem = hours;
  const catBreak = cats.map((c, ci) => {
    const h = ci === cats.length - 1 ? parseFloat(rem.toFixed(1)) : parseFloat((rem * rndf(0.4, 0.7)).toFixed(1));
    rem = parseFloat((rem - h).toFixed(1));
    return `${c}: ${h}h`;
  }).join('; ');
  return { date: fakeDate(59 - i), hours, catBreak, studied };
});

// ─── Analytics helpers ────────────────────────────────────────────────────────
function monthKey(dateStr) { return dateStr.slice(0, 7); }
function monthLabel(key) {
  const d = new Date(key + '-01');
  return d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
}

// ─── WORKBOOK ─────────────────────────────────────────────────────────────────
async function buildWorkbook() {
  const wb = new ExcelJS.Workbook();
  wb.creator  = 'Tracker App';
  wb.created  = new Date();
  wb.modified = new Date();

  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 1 — FITNESS_LOG
  // ═══════════════════════════════════════════════════════════════════════════
  const wsFit = wb.addWorksheet('FITNESS_LOG', { tabColor: { argb: 'FF' + TAB.fitness } });
  wsFit.views = [{ state: 'frozen', ySplit: 1 }];

  const fitCols = [
    { label: 'Date',           key: 'date',    width: 14 },
    { label: 'Weekday',        key: 'wday',    width: 12 },
    { label: 'Week #',         key: 'wk',      width: 10 },
    { label: 'Month',          key: 'mon',     width: 14 },
    { label: 'Type',           key: 'type',    width: 12 },
    { label: 'Workouts',       key: 'wt',      width: 32 },
    { label: 'Workout Count',  key: 'wtc',     width: 16 },
    { label: 'Tags',           key: 'tags',    width: 20 },
    { label: 'Remarks',        key: 'rem',     width: 30 },
  ];
  fitCols.forEach((c, i) => { wsFit.getColumn(i + 1).width = c.width; });
  headerRow(wsFit, fitCols, NAVY);
  wsFit.autoFilter = { from: 'A1', to: { row: 1, column: fitCols.length } };

  fitnessData.forEach((d, i) => {
    const r = i + 2;
    const row = wsFit.addRow([
      d.date,
      { formula: `=TEXT(A${r},"DDD")` },
      { formula: `=WEEKNUM(A${r},2)` },
      { formula: `=TEXT(A${r},"MMM YYYY")` },
      d.rest ? 'Rest' : 'Workout',
      d.workouts.join(', '),
      { formula: `=IF(E${r}="Workout",IF(F${r}="",0,LEN(F${r})-LEN(SUBSTITUTE(F${r},",",""))+1),0)` },
      d.tags,
      d.remarks,
    ]);
    const bg = d.rest ? 'D6E8FF' : (i % 2 === 0 ? WHITE : ROW_ALT);
    dataRow(wsFit, r, false, bg);
    const typeCell = row.getCell(5);
    typeCell.font = fnt({ bold: true, color: { argb: 'FF' + (d.rest ? '1D4ED8' : GREEN_FG) } });
  });


  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 2 — NOFAP_LOG
  // ═══════════════════════════════════════════════════════════════════════════
  const wsNF = wb.addWorksheet('NOFAP_LOG', { tabColor: { argb: 'FF' + TAB.nofap } });
  wsNF.views = [{ state: 'frozen', ySplit: 1 }];

  const nfCols = [
    { label: 'Date',          width: 14 },
    { label: 'Weekday',       width: 12 },
    { label: 'Week #',        width: 10 },
    { label: 'Month',         width: 14 },
    { label: 'Urge Count',    width: 14 },
    { label: 'Status',        width: 12 },
    { label: 'Tags',          width: 20 },
    { label: 'Remarks',       width: 30 },
  ];
  nfCols.forEach((c, i) => { wsNF.getColumn(i + 1).width = c.width; });
  headerRow(wsNF, nfCols, NAVY);
  wsNF.autoFilter = { from: 'A1', to: { row: 1, column: nfCols.length } };

  nofapData.forEach((d, i) => {
    const r = i + 2;
    wsNF.addRow([
      d.date,
      { formula: `=TEXT(A${r},"DDD")` },
      { formula: `=WEEKNUM(A${r},2)` },
      { formula: `=TEXT(A${r},"MMM YYYY")` },
      d.count,
      { formula: `=IF(E${r}=0,"Clean","Relapse")` },
      d.tags,
      '',
    ]);
    const bg = d.count === 0 ? GREEN_BG : d.count === 1 ? AMBER_BG : RED_BG;
    dataRow(wsNF, r, false, bg);
    const statusCell = wsNF.getRow(r).getCell(6);
    statusCell.font = fnt({ bold: true, color: { argb: 'FF' + (d.count === 0 ? GREEN_FG : RED_FG) } });
  });


  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 3 — DIET_LOG
  // ═══════════════════════════════════════════════════════════════════════════
  const wsDiet = wb.addWorksheet('DIET_LOG', { tabColor: { argb: 'FF' + TAB.diet } });
  wsDiet.views = [{ state: 'frozen', ySplit: 1 }];

  const dietCols = [
    { label: 'Date',         width: 14 },
    { label: 'Weekday',      width: 12 },
    { label: 'Week #',       width: 10 },
    { label: 'Month',        width: 14 },
    { label: 'Calories',     width: 12 },
    { label: 'Protein (g)',  width: 13 },
    { label: 'Carbs (g)',    width: 12 },
    { label: 'Fat (g)',      width: 12 },
    { label: 'Water (ml)',   width: 13 },
    { label: 'Water (L)',    width: 12 },
    { label: 'Protein Cal%', width: 13 },
    { label: 'Carbs Cal%',   width: 12 },
    { label: 'Fat Cal%',     width: 12 },
    { label: 'Meals',        width: 10 },
    { label: 'Meal Names',   width: 40 },
    { label: 'Remarks',      width: 25 },
  ];
  dietCols.forEach((c, i) => { wsDiet.getColumn(i + 1).width = c.width; });
  headerRow(wsDiet, dietCols, NAVY);
  wsDiet.autoFilter = { from: 'A1', to: { row: 1, column: dietCols.length } };

  dietData.forEach((d, i) => {
    const r = i + 2;
    wsDiet.addRow([
      d.date,
      { formula: `=TEXT(A${r},"DDD")` },
      { formula: `=WEEKNUM(A${r},2)` },
      { formula: `=TEXT(A${r},"MMM YYYY")` },
      d.cal,
      d.prot,
      d.carb,
      d.fat,
      d.water,
      { formula: `=I${r}/1000` },
      { formula: `=IF(E${r}>0,ROUND(F${r}*4/E${r}*100,1),0)` },
      { formula: `=IF(E${r}>0,ROUND(G${r}*4/E${r}*100,1),0)` },
      { formula: `=IF(E${r}>0,ROUND(H${r}*9/E${r}*100,1),0)` },
      d.mealCount,
      d.mealNames,
      '',
    ]);
    const bg = d.cal > 2700 ? AMBER_BG : i % 2 === 0 ? WHITE : ROW_ALT;
    dataRow(wsDiet, r, false, bg);
    // Format water L to 2 dp
    wsDiet.getRow(r).getCell(10).numFmt = '0.00';
    wsDiet.getRow(r).getCell(11).numFmt = '0.0"%"';
    wsDiet.getRow(r).getCell(12).numFmt = '0.0"%"';
    wsDiet.getRow(r).getCell(13).numFmt = '0.0"%"';
  });


  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 4 — GMAT_LOG
  // ═══════════════════════════════════════════════════════════════════════════
  const wsGmat = wb.addWorksheet('GMAT_LOG', { tabColor: { argb: 'FF' + TAB.gmat } });
  wsGmat.views = [{ state: 'frozen', ySplit: 1 }];

  const gmatCols = [
    { label: 'Date',               width: 14 },
    { label: 'Weekday',            width: 12 },
    { label: 'Week #',             width: 10 },
    { label: 'Month',              width: 14 },
    { label: 'Hours',              width: 10 },
    { label: 'Minutes',            width: 12 },
    { label: 'Category Breakdown', width: 36 },
    { label: 'Remarks',            width: 28 },
    { label: 'Cumulative Hours',   width: 18 },
  ];
  gmatCols.forEach((c, i) => { wsGmat.getColumn(i + 1).width = c.width; });
  headerRow(wsGmat, gmatCols, NAVY);
  wsGmat.autoFilter = { from: 'A1', to: { row: 1, column: gmatCols.length } };

  gmatData.forEach((d, i) => {
    const r = i + 2;
    wsGmat.addRow([
      d.date,
      { formula: `=TEXT(A${r},"DDD")` },
      { formula: `=WEEKNUM(A${r},2)` },
      { formula: `=TEXT(A${r},"MMM YYYY")` },
      d.hours,
      { formula: `=E${r}*60` },
      d.catBreak,
      '',
      { formula: `=SUM($E$2:E${r})` },
    ]);
    const bg = d.hours >= 3 ? GREEN_BG : d.hours === 0 ? RED_BG : i % 2 === 0 ? WHITE : ROW_ALT;
    dataRow(wsGmat, r, false, bg);
    wsGmat.getRow(r).getCell(5).numFmt = '0.0';
    wsGmat.getRow(r).getCell(6).numFmt = '0';
    wsGmat.getRow(r).getCell(9).numFmt = '0.0';
  });


  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 5 — FITNESS_ANALYTICS
  // ═══════════════════════════════════════════════════════════════════════════
  const wsFA = wb.addWorksheet('FITNESS_ANALYTICS', { tabColor: { argb: 'FF' + TAB.fitness } });
  wsFA.views = [{ showGridLines: false }];
  wsFA.getColumn(1).width = 32;
  wsFA.getColumn(2).width = 18;
  for (let c = 3; c <= 8; c++) wsFA.getColumn(c).width = 14;

  // Title
  wsFA.mergeCells('A1:H1');
  const faTitle = wsFA.getCell('A1');
  faTitle.value     = 'FITNESS — ANALYTICS REPORT';
  faTitle.fill      = fill(TAB.fitness);
  faTitle.font      = fnt({ bold: true, size: 14, color: { argb: 'FFFFFFFF' } });
  faTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsFA.getRow(1).height = 32;
  wsFA.mergeCells('A2:H2');
  wsFA.getCell('A2').value     = `Period: ${fakeDate(59)} — ${fakeDate(0)}`;
  wsFA.getCell('A2').font      = fnt({ italic: true, color: { argb: 'FF888888' } });
  wsFA.getCell('A2').fill      = fill(SECT_BG);
  wsFA.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
  wsFA.getRow(2).height = 18;

  // ── Section: Summary Stats
  let row = 4;
  sectionTitle(wsFA, 'Summary Statistics', 2, row++);
  const workoutDays = fitnessData.filter(d => !d.rest).length;
  const restDays    = fitnessData.filter(d => d.rest).length;
  const consistency = Math.round(fitnessData.length / 60 * 100);
  kvRow(wsFA, 'Total Entries (60d)', fitnessData.length, row++);
  kvRow(wsFA, 'Workout Days', workoutDays, row++, TAB.fitness);
  kvRow(wsFA, 'Rest Days', restDays, row++);
  kvRow(wsFA, 'Consistency Rate', `${consistency}%`, row++, workoutDays/60 >= 0.7 ? GREEN_FG : AMBER_FG);
  kvRow(wsFA, 'Avg Workouts / Week', (workoutDays / (60/7)).toFixed(1), row++);

  // streak calc
  let curStreak = 0, bestStreak = 0, streak = 0;
  const fitDateSet = new Set(fitnessData.map(d => d.date));
  for (let i = 0; i <= 59; i++) {
    const d = fakeDate(i);
    if (fitDateSet.has(d)) { streak++; bestStreak = Math.max(bestStreak, streak); }
    else { if (i === 0) streak = 0; else { if (curStreak === 0) curStreak = streak; streak = 0; } }
  }
  if (curStreak === 0) curStreak = streak;
  kvRow(wsFA, 'Current Streak (days)', curStreak, row++, curStreak >= 7 ? GREEN_FG : null);
  kvRow(wsFA, 'Best Streak (days)', Math.max(bestStreak, streak), row++, GREEN_FG);

  spacer(wsFA); row++;

  // ── Section: Monthly Breakdown
  sectionTitle(wsFA, 'Monthly Breakdown', 5, row);
  wsFA.getRow(row).height = 20;
  row++;
  const mhRow = wsFA.addRow(['Month', 'Workout Days', 'Rest Days', 'Total Entries', 'Workout Rate']);
  mhRow.eachCell({ includeEmpty: true }, (cell, ci) => {
    cell.fill      = fill(NAVY2);
    cell.font      = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border    = border();
  });
  mhRow.height = 18;
  row++;

  const monthFit = {};
  fitnessData.forEach(d => {
    const mk = monthKey(d.date);
    if (!monthFit[mk]) monthFit[mk] = { wd: 0, rd: 0 };
    d.rest ? monthFit[mk].rd++ : monthFit[mk].wd++;
  });
  Object.entries(monthFit).forEach(([mk, v], i) => {
    const total = v.wd + v.rd;
    const rate  = total ? Math.round(v.wd / total * 100) : 0;
    const dr = wsFA.addRow([monthLabel(mk), v.wd, v.rd, total, `${rate}%`]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill      = fill(i % 2 === 0 ? WHITE : ROW_ALT);
      cell.font      = fnt();
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border    = hBorder();
    });
    const rateCell = dr.getCell(5);
    rateCell.font = fnt({ bold: true, color: { argb: 'FF' + (rate >= 70 ? GREEN_FG : AMBER_FG) } });
    dr.height = 18;
    row++;
  });

  spacer(wsFA); row++;

  // ── Section: Workout Type Frequency
  sectionTitle(wsFA, 'Workout Type Frequency', 3, row++);
  const wfRow = wsFA.addRow(['Workout Type', 'Sessions', 'Visual Bar']);
  wfRow.eachCell(cell => {
    cell.fill = fill(NAVY2); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  wfRow.height = 18; row++;
  const wfMap = {};
  fitnessData.forEach(d => d.workouts.forEach(w => { wfMap[w] = (wfMap[w] || 0) + 1; }));
  const maxWF = Math.max(...Object.values(wfMap), 1);
  wsFA.getColumn(3).width = 30;
  Object.entries(wfMap).sort((a,b) => b[1]-a[1]).forEach(([w, n], i) => {
    const bar = '█'.repeat(Math.round(n / maxWF * 20));
    const dr  = wsFA.addRow([w, n, bar]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt(); cell.border = hBorder();
      cell.alignment = { vertical: 'middle', horizontal: i === 2 ? 'left' : 'center' };
    });
    dr.getCell(3).font = fnt({ color: { argb: 'FF' + TAB.fitness } });
    dr.height = 18; row++;
  });


  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 6 — NOFAP_ANALYTICS
  // ═══════════════════════════════════════════════════════════════════════════
  const wsNA = wb.addWorksheet('NOFAP_ANALYTICS', { tabColor: { argb: 'FF' + TAB.nofap } });
  wsNA.views = [{ showGridLines: false }];
  wsNA.getColumn(1).width = 32;
  wsNA.getColumn(2).width = 18;
  for (let c = 3; c <= 8; c++) wsNA.getColumn(c).width = 14;

  wsNA.mergeCells('A1:H1');
  const naTitle = wsNA.getCell('A1');
  naTitle.value     = 'NOFAP — ANALYTICS REPORT';
  naTitle.fill      = fill(TAB.nofap);
  naTitle.font      = fnt({ bold: true, size: 14, color: { argb: 'FFFFFFFF' } });
  naTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsNA.getRow(1).height = 32;
  wsNA.mergeCells('A2:H2');
  wsNA.getCell('A2').value     = `Period: ${fakeDate(59)} — ${fakeDate(0)}`;
  wsNA.getCell('A2').font      = fnt({ italic: true, color: { argb: 'FF888888' } });
  wsNA.getCell('A2').fill      = fill(SECT_BG);
  wsNA.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
  wsNA.getRow(2).height = 18;

  let nrow = 4;
  sectionTitle(wsNA, 'Summary Statistics', 2, nrow++);
  const cleanDays  = nofapData.filter(d => d.count === 0).length;
  const totalUrges = nofapData.reduce((s, d) => s + d.count, 0);
  const cleanRate  = Math.round(cleanDays / nofapData.length * 100);
  kvRow(wsNA, 'Total Entries (60d)', nofapData.length, nrow++);
  kvRow(wsNA, 'Clean Days', cleanDays, nrow++, GREEN_FG);
  kvRow(wsNA, 'Relapse Days', nofapData.length - cleanDays, nrow++, RED_FG);
  kvRow(wsNA, 'Total Urges', totalUrges, nrow++);
  kvRow(wsNA, 'Avg Urges / Day', (totalUrges / nofapData.length).toFixed(2), nrow++);
  kvRow(wsNA, 'Clean Rate', `${cleanRate}%`, nrow++, cleanRate >= 80 ? GREEN_FG : cleanRate >= 50 ? AMBER_FG : RED_FG);

  // nofap streaks
  let nfCur = 0, nfBest = 0, nfStr = 0;
  const sorted = [...nofapData].sort((a, b) => b.date.localeCompare(a.date));
  for (const e of sorted) {
    if (e.count === 0) { nfStr++; nfBest = Math.max(nfBest, nfStr); }
    else { if (nfCur === 0) nfCur = nfStr; nfStr = 0; }
  }
  if (nfCur === 0) nfCur = nfStr;
  kvRow(wsNA, 'Current Clean Streak', nfCur, nrow++, nfCur >= 14 ? GREEN_FG : null);
  kvRow(wsNA, 'Best Clean Streak', Math.max(nfBest, nfStr), nrow++, GREEN_FG);

  spacer(wsNA); nrow++;

  // Monthly breakdown
  sectionTitle(wsNA, 'Monthly Breakdown', 5, nrow);
  wsNA.getRow(nrow).height = 20; nrow++;
  const nmhRow = wsNA.addRow(['Month', 'Clean Days', 'Relapse Days', 'Total Urges', 'Clean Rate']);
  nmhRow.eachCell({ includeEmpty: true }, cell => {
    cell.fill = fill(NAVY2); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  nmhRow.height = 18; nrow++;
  const monthNF = {};
  nofapData.forEach(d => {
    const mk = monthKey(d.date);
    if (!monthNF[mk]) monthNF[mk] = { clean: 0, relapse: 0, urges: 0 };
    if (d.count === 0) monthNF[mk].clean++; else { monthNF[mk].relapse++; monthNF[mk].urges += d.count; }
  });
  Object.entries(monthNF).forEach(([mk, v], i) => {
    const total = v.clean + v.relapse;
    const cr = total ? Math.round(v.clean / total * 100) : 0;
    const dr = wsNA.addRow([monthLabel(mk), v.clean, v.relapse, v.urges, `${cr}%`]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt();
      cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = hBorder();
    });
    dr.getCell(5).font = fnt({ bold: true, color: { argb: 'FF' + (cr >= 80 ? GREEN_FG : cr >= 50 ? AMBER_FG : RED_FG) } });
    dr.height = 18; nrow++;
  });

  spacer(wsNA); nrow++;

  // Weekday frequency
  sectionTitle(wsNA, 'Urge Frequency by Weekday', 3, nrow++);
  const wdHdr = wsNA.addRow(['Weekday', 'Avg Urges', 'Visual Bar']);
  wdHdr.eachCell(cell => {
    cell.fill = fill(NAVY2); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  wdHdr.height = 18; nrow++;
  wsNA.getColumn(3).width = 28;
  const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const wdCounts = Array(7).fill(0), wdOcc = Array(7).fill(0);
  nofapData.forEach(d => {
    const dow = new Date(d.date + 'T00:00:00').getDay();
    wdCounts[dow] += d.count; wdOcc[dow]++;
  });
  const maxWD = Math.max(...[1,2,3,4,5,6,0].map(dow => wdOcc[dow] ? wdCounts[dow]/wdOcc[dow] : 0), 1);
  [1,2,3,4,5,6,0].forEach((dow, i) => {
    const avg = wdOcc[dow] ? parseFloat((wdCounts[dow] / wdOcc[dow]).toFixed(2)) : 0;
    const bar = avg > 0 ? '█'.repeat(Math.round(avg / maxWD * 15)) : '—';
    const dr  = wsNA.addRow([DAY_NAMES[dow], avg, bar]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt(); cell.border = hBorder();
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    const barColor = avg === 0 ? GREEN_FG : avg < 1 ? AMBER_FG : RED_FG;
    dr.getCell(3).font = fnt({ color: { argb: 'FF' + barColor } });
    dr.height = 18; nrow++;
  });


  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 7 — DIET_ANALYTICS
  // ═══════════════════════════════════════════════════════════════════════════
  const wsDA = wb.addWorksheet('DIET_ANALYTICS', { tabColor: { argb: 'FF' + TAB.diet } });
  wsDA.views = [{ showGridLines: false }];
  wsDA.getColumn(1).width = 32;
  wsDA.getColumn(2).width = 18;
  for (let c = 3; c <= 10; c++) wsDA.getColumn(c).width = 14;

  wsDA.mergeCells('A1:H1');
  const daTitle = wsDA.getCell('A1');
  daTitle.value     = 'DIET — ANALYTICS REPORT';
  daTitle.fill      = fill(TAB.diet);
  daTitle.font      = fnt({ bold: true, size: 14, color: { argb: 'FFFFFFFF' } });
  daTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsDA.getRow(1).height = 32;
  wsDA.mergeCells('A2:H2');
  wsDA.getCell('A2').value     = `Period: ${fakeDate(59)} — ${fakeDate(0)}`;
  wsDA.getCell('A2').font      = fnt({ italic: true, color: { argb: 'FF888888' } });
  wsDA.getCell('A2').fill      = fill(SECT_BG);
  wsDA.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
  wsDA.getRow(2).height = 18;

  let drow = 4;
  sectionTitle(wsDA, 'Summary Statistics', 2, drow++);
  const n = dietData.length;
  const avgCal   = Math.round(dietData.reduce((s,d) => s+d.cal,   0) / n);
  const avgProt  = Math.round(dietData.reduce((s,d) => s+d.prot,  0) / n);
  const avgCarb  = Math.round(dietData.reduce((s,d) => s+d.carb,  0) / n);
  const avgFat   = Math.round(dietData.reduce((s,d) => s+d.fat,   0) / n);
  const avgWater = Math.round(dietData.reduce((s,d) => s+d.water, 0) / n);
  const totMeals = dietData.reduce((s,d) => s+d.mealCount, 0);
  kvRow(wsDA, 'Days Tracked', n, drow++);
  kvRow(wsDA, 'Avg Calories / Day', avgCal, drow++);
  kvRow(wsDA, 'Avg Protein (g)', avgProt, drow++, GREEN_FG);
  kvRow(wsDA, 'Avg Carbs (g)', avgCarb, drow++);
  kvRow(wsDA, 'Avg Fat (g)', avgFat, drow++);
  kvRow(wsDA, `Avg Water`, `${(avgWater/1000).toFixed(1)} L`, drow++);
  kvRow(wsDA, 'Total Meals Logged', totMeals, drow++);
  kvRow(wsDA, 'Avg Meals / Day', (totMeals / n).toFixed(1), drow++);

  spacer(wsDA); drow++;

  // Macro split
  sectionTitle(wsDA, 'Macro Split (Period Totals)', 4, drow++);
  const mshRow = wsDA.addRow(['Macro', 'Total (g)', 'Cal Contribution', 'Share (%)']);
  mshRow.eachCell({ includeEmpty: true }, cell => {
    cell.fill = fill(NAVY2); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  mshRow.height = 18; drow++;
  const totProt = dietData.reduce((s,d) => s+d.prot, 0);
  const totCarb = dietData.reduce((s,d) => s+d.carb, 0);
  const totFat  = dietData.reduce((s,d) => s+d.fat,  0);
  const totCalFromMacros = totProt*4 + totCarb*4 + totFat*9;
  [
    ['Protein', totProt, totProt*4, Math.round(totProt*4/totCalFromMacros*100), 'D4F5E0'],
    ['Carbs',   totCarb, totCarb*4, Math.round(totCarb*4/totCalFromMacros*100), 'D6E8FF'],
    ['Fat',     totFat,  totFat*9,  Math.round(totFat*9/totCalFromMacros*100),  'FFF0CC'],
  ].forEach(([name, g, calCon, pct, bg], i) => {
    const dr = wsDA.addRow([name, Math.round(g), Math.round(calCon), `${pct}%`]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(bg); cell.font = fnt(); cell.border = hBorder();
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    dr.getCell(1).font = fnt({ bold: true });
    dr.height = 18; drow++;
  });

  spacer(wsDA); drow++;

  // Monthly averages
  sectionTitle(wsDA, 'Monthly Averages', 7, drow);
  wsDA.getRow(drow).height = 20; drow++;
  const dmhRow = wsDA.addRow(['Month', 'Avg Cal', 'Avg Protein', 'Avg Carbs', 'Avg Fat', 'Avg Water (L)', 'Total Meals']);
  dmhRow.eachCell({ includeEmpty: true }, cell => {
    cell.fill = fill(NAVY2); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  dmhRow.height = 18; drow++;
  const monthDiet = {};
  dietData.forEach(d => {
    const mk = monthKey(d.date);
    if (!monthDiet[mk]) monthDiet[mk] = { cal:[], prot:[], carb:[], fat:[], water:[], meals: 0 };
    monthDiet[mk].cal.push(d.cal); monthDiet[mk].prot.push(d.prot);
    monthDiet[mk].carb.push(d.carb); monthDiet[mk].fat.push(d.fat);
    monthDiet[mk].water.push(d.water); monthDiet[mk].meals += d.mealCount;
  });
  const avg = arr => Math.round(arr.reduce((s,v) => s+v, 0) / arr.length);
  Object.entries(monthDiet).forEach(([mk, v], i) => {
    const dr = wsDA.addRow([monthLabel(mk), avg(v.cal), avg(v.prot), avg(v.carb), avg(v.fat), (avg(v.water)/1000).toFixed(1), v.meals]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt();
      cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = hBorder();
    });
    dr.height = 18; drow++;
  });

  spacer(wsDA); drow++;

  // Top 10 most eaten meals
  sectionTitle(wsDA, 'Top Meals by Frequency', 3, drow++);
  const mfhRow = wsDA.addRow(['Meal Name', 'Times Logged', 'Frequency Bar']);
  mfhRow.eachCell(cell => {
    cell.fill = fill(NAVY2); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  mfhRow.height = 18; drow++;
  wsDA.getColumn(1).width = 30; wsDA.getColumn(3).width = 28;
  const mealFreq = {};
  dietData.forEach(d => d.mealNames.split(', ').forEach(m => { mealFreq[m] = (mealFreq[m] || 0) + 1; }));
  const maxMF = Math.max(...Object.values(mealFreq), 1);
  Object.entries(mealFreq).sort((a,b) => b[1]-a[1]).slice(0,10).forEach(([m, cnt], i) => {
    const bar = '█'.repeat(Math.round(cnt / maxMF * 18));
    const dr  = wsDA.addRow([m, cnt, bar]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt(); cell.border = hBorder();
      cell.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 'center' };
    });
    dr.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    dr.getCell(3).font = fnt({ color: { argb: 'FF' + TAB.diet } });
    dr.height = 18; drow++;
  });


  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 8 — GMAT_ANALYTICS
  // ═══════════════════════════════════════════════════════════════════════════
  const wsGA = wb.addWorksheet('GMAT_ANALYTICS', { tabColor: { argb: 'FF' + TAB.gmat } });
  wsGA.views = [{ showGridLines: false }];
  wsGA.getColumn(1).width = 32;
  wsGA.getColumn(2).width = 18;
  for (let c = 3; c <= 8; c++) wsGA.getColumn(c).width = 14;

  wsGA.mergeCells('A1:H1');
  const gaTitle = wsGA.getCell('A1');
  gaTitle.value     = 'GMAT — ANALYTICS REPORT';
  gaTitle.fill      = fill(TAB.gmat);
  gaTitle.font      = fnt({ bold: true, size: 14, color: { argb: 'FFFFFFFF' } });
  gaTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsGA.getRow(1).height = 32;
  wsGA.mergeCells('A2:H2');
  wsGA.getCell('A2').value     = `Period: ${fakeDate(59)} — ${fakeDate(0)}`;
  wsGA.getCell('A2').font      = fnt({ italic: true, color: { argb: 'FF888888' } });
  wsGA.getCell('A2').fill      = fill(SECT_BG);
  wsGA.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
  wsGA.getRow(2).height = 18;

  let grow = 4;
  sectionTitle(wsGA, 'Summary Statistics', 2, grow++);
  const studiedDays = gmatData.filter(d => d.studied).length;
  const totalHours  = parseFloat(gmatData.reduce((s,d) => s+d.hours, 0).toFixed(1));
  const avgHours    = parseFloat((totalHours / gmatData.length).toFixed(2));
  const topDay      = gmatData.reduce((a, b) => b.hours > a.hours ? b : a);
  kvRow(wsGA, 'Total Days in Period', gmatData.length, grow++);
  kvRow(wsGA, 'Days Studied', studiedDays, grow++, GREEN_FG);
  kvRow(wsGA, 'Days Skipped', gmatData.length - studiedDays, grow++, RED_FG);
  kvRow(wsGA, 'Study Consistency', `${Math.round(studiedDays/gmatData.length*100)}%`, grow++);
  kvRow(wsGA, 'Total Hours Studied', `${totalHours}h`, grow++, GREEN_FG);
  kvRow(wsGA, 'Avg Hours / Day (all)', avgHours, grow++);
  kvRow(wsGA, 'Avg Hours / Study Day', parseFloat((totalHours / studiedDays).toFixed(2)), grow++);
  kvRow(wsGA, 'Best Study Day', `${topDay.date}  (${topDay.hours}h)`, grow++, GREEN_FG);
  kvRow(wsGA, 'Total Minutes Studied', Math.round(totalHours * 60), grow++);

  spacer(wsGA); grow++;

  // Category breakdown
  sectionTitle(wsGA, 'Category Breakdown', 4, grow++);
  const ghRow = wsGA.addRow(['Category', 'Hours', 'Share (%)', 'Visual Bar']);
  ghRow.eachCell({ includeEmpty: true }, cell => {
    cell.fill = fill(NAVY2); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  ghRow.height = 18; grow++;
  wsGA.getColumn(4).width = 28;

  const catTotals = {};
  gmatData.forEach(d => {
    if (!d.catBreak) return;
    d.catBreak.split('; ').forEach(part => {
      const m = part.match(/^(\w+):\s*([\d.]+)h/);
      if (m) catTotals[m[1]] = parseFloat(((catTotals[m[1]] || 0) + parseFloat(m[2])).toFixed(1));
    });
  });
  const maxCat = Math.max(...Object.values(catTotals), 1);
  Object.entries(catTotals).sort((a,b) => b[1]-a[1]).forEach(([cat, h], i) => {
    const pct = Math.round(h / totalHours * 100);
    const bar = '█'.repeat(Math.round(h / maxCat * 18));
    const dr  = wsGA.addRow([cat, h, `${pct}%`, bar]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt(); cell.border = hBorder();
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    dr.getCell(4).font = fnt({ color: { argb: 'FF' + TAB.gmat } });
    dr.height = 18; grow++;
  });

  spacer(wsGA); grow++;

  // Monthly breakdown
  sectionTitle(wsGA, 'Monthly Study Breakdown', 5, grow);
  wsGA.getRow(grow).height = 20; grow++;
  const gmhRow = wsGA.addRow(['Month', 'Days Studied', 'Total Hours', 'Avg Hrs/Day', 'Cumul. Hours']);
  gmhRow.eachCell({ includeEmpty: true }, cell => {
    cell.fill = fill(NAVY2); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  gmhRow.height = 18; grow++;
  const monthGmat = {};
  gmatData.forEach(d => {
    const mk = monthKey(d.date);
    if (!monthGmat[mk]) monthGmat[mk] = { days: 0, hours: 0 };
    if (d.studied) { monthGmat[mk].days++; monthGmat[mk].hours = parseFloat((monthGmat[mk].hours + d.hours).toFixed(1)); }
  });
  let cumul = 0;
  Object.entries(monthGmat).forEach(([mk, v], i) => {
    cumul = parseFloat((cumul + v.hours).toFixed(1));
    const avgH = v.days ? parseFloat((v.hours / v.days).toFixed(2)) : 0;
    const dr = wsGA.addRow([monthLabel(mk), v.days, v.hours, avgH, cumul]);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt();
      cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = hBorder();
    });
    dr.getCell(5).font = fnt({ bold: true, color: { argb: 'FF' + TAB.gmat } });
    dr.height = 18; grow++;
  });


  // ═══════════════════════════════════════════════════════════════════════════
  // SHEET 9 — DASHBOARD
  // ═══════════════════════════════════════════════════════════════════════════
  const wsDB = wb.addWorksheet('DASHBOARD', { tabColor: { argb: 'FF' + TAB.dash } });
  wsDB.views = [{ showGridLines: false }];
  for (let c = 1; c <= 10; c++) wsDB.getColumn(c).width = 16;
  wsDB.getColumn(1).width = 22;

  // ── Main title banner
  wsDB.mergeCells('A1:J1');
  const dbTitle = wsDB.getCell('A1');
  dbTitle.value     = 'PERSONAL PERFORMANCE DASHBOARD';
  dbTitle.fill      = fill(NAVY);
  dbTitle.font      = fnt({ bold: true, size: 16, color: { argb: 'FFFFFFFF' } });
  dbTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  wsDB.getRow(1).height = 40;

  wsDB.mergeCells('A2:J2');
  const dbSub = wsDB.getCell('A2');
  dbSub.value     = `Period: ${fakeDate(59)} — ${fakeDate(0)}   |   Generated: ${new Date().toLocaleDateString('en-US', {month:'long',day:'numeric',year:'numeric'})}`;
  dbSub.fill      = fill(SECT_BG);
  dbSub.font      = fnt({ italic: true, size: 10, color: { argb: 'FF555555' } });
  dbSub.alignment = { horizontal: 'center', vertical: 'middle' };
  wsDB.getRow(2).height = 20;

  wsDB.addRow([]); // spacer row 3

  // ── KPI blocks: 4 trackers, each 2 cols wide, rows 4–11
  const kpis = [
    { label: 'FITNESS', color: TAB.fitness, stats: [
      ['Workout Days', `${workoutDays} / 60`, GREEN_FG],
      ['Rest Days', `${restDays}`, null],
      ['Current Streak', `${curStreak}d`, curStreak >= 7 ? GREEN_FG : AMBER_FG],
      ['Best Streak', `${Math.max(bestStreak, streak)}d`, GREEN_FG],
      ['Consistency', `${Math.round(workoutDays/60*100)}%`, null],
      ['Avg / Week', `${(workoutDays/(60/7)).toFixed(1)}`, null],
    ]},
    { label: 'NOFAP', color: TAB.nofap, stats: [
      ['Clean Days', `${cleanDays} / 60`, GREEN_FG],
      ['Total Urges', `${totalUrges}`, RED_FG],
      ['Clean Rate', `${cleanRate}%`, cleanRate >= 80 ? GREEN_FG : AMBER_FG],
      ['Current Streak', `${nfCur}d`, nfCur >= 14 ? GREEN_FG : null],
      ['Best Streak', `${Math.max(nfBest, nfStr)}d`, GREEN_FG],
      ['Avg Urges/Day', `${(totalUrges/60).toFixed(2)}`, null],
    ]},
    { label: 'DIET', color: TAB.diet, stats: [
      ['Avg Calories', `${avgCal} kcal`, null],
      ['Avg Protein', `${avgProt}g`, GREEN_FG],
      ['Avg Carbs', `${avgCarb}g`, null],
      ['Avg Fat', `${avgFat}g`, null],
      ['Avg Water', `${(avgWater/1000).toFixed(1)} L`, null],
      ['Total Meals', `${totMeals}`, null],
    ]},
    { label: 'GMAT', color: TAB.gmat, stats: [
      ['Days Studied', `${studiedDays} / 60`, GREEN_FG],
      ['Total Hours', `${totalHours}h`, GREEN_FG],
      ['Avg Hrs/Day', `${avgHours}h`, null],
      ['Study Rate', `${Math.round(studiedDays/60*100)}%`, null],
      ['Best Day', `${topDay.hours}h`, GREEN_FG],
      ['Total Minutes', `${Math.round(totalHours*60)}`, null],
    ]},
  ];

  kpis.forEach((kpi, ki) => {
    const startCol = ki * 2 + 1;  // cols 1,3,5,7

    // KPI header
    wsDB.mergeCells(4, startCol, 4, startCol + 1);
    const hc = wsDB.getCell(4, startCol);
    hc.value     = kpi.label;
    hc.fill      = fill(kpi.color);
    hc.font      = fnt({ bold: true, size: 11, color: { argb: 'FFFFFFFF' } });
    hc.alignment = { horizontal: 'center', vertical: 'middle' };
    hc.border    = border('medium');
    wsDB.getRow(4).height = 24;

    // KPI stat rows
    kpi.stats.forEach((stat, si) => {
      const rowIdx = 5 + si;
      const lc = wsDB.getCell(rowIdx, startCol);
      const vc = wsDB.getCell(rowIdx, startCol + 1);
      lc.value = stat[0];
      vc.value = stat[1];
      lc.fill  = fill(SECT_BG);
      vc.fill  = fill(WHITE);
      lc.font  = fnt({ color: { argb: 'FF555555' }, size: 10 });
      vc.font  = fnt({ bold: true, size: 10, color: { argb: 'FF' + (stat[2] || NAVY) } });
      lc.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      vc.alignment = { vertical: 'middle', horizontal: 'right', indent: 1 };
      lc.border = hBorder();
      vc.border = hBorder();
      wsDB.getRow(rowIdx).height = 20;
    });
  });

  wsDB.addRow([]); // row 11 spacer

  // ── Cross-tracker comparison table (rows 13+)
  const ctRow = 13;
  wsDB.mergeCells(`A${ctRow}:J${ctRow}`);
  wsDB.getCell(`A${ctRow}`).value     = 'CROSS-TRACKER SUMMARY (60-DAY PERIOD)';
  wsDB.getCell(`A${ctRow}`).fill      = fill(NAVY2);
  wsDB.getCell(`A${ctRow}`).font      = fnt({ bold: true, size: 11, color: { argb: 'FFFFFFFF' } });
  wsDB.getCell(`A${ctRow}`).alignment = { horizontal: 'center', vertical: 'middle' };
  wsDB.getRow(ctRow).height = 22;

  const ctHdrRow = wsDB.addRow(['Metric', 'Fitness', 'NoFap', 'Diet', 'GMAT']);
  ctHdrRow.eachCell({ includeEmpty: true }, cell => {
    cell.fill = fill(NAVY); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  ctHdrRow.height = 20;

  const ctData = [
    ['Days Tracked',    `${fitnessData.length}`, `${nofapData.length}`, `${dietData.length}`, `${gmatData.length}`],
    ['Active Days',     `${workoutDays}`,         `${cleanDays}`,       `${dietData.length}`, `${studiedDays}`],
    ['Consistency',     `${Math.round(workoutDays/60*100)}%`, `${cleanRate}%`, `100%`, `${Math.round(studiedDays/60*100)}%`],
    ['Current Streak',  `${curStreak}d`,           `${nfCur}d`,          '—',       '—'],
    ['Best Streak',     `${Math.max(bestStreak,streak)}d`, `${Math.max(nfBest,nfStr)}d`, '—', '—'],
    ['Key Metric',      `${workoutDays} workouts`, `${totalUrges} urges`, `${avgCal} kcal avg`, `${totalHours}h studied`],
  ];

  ctData.forEach((r, i) => {
    const dr = wsDB.addRow(r);
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt();
      cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = hBorder();
    });
    dr.getCell(1).font = fnt({ bold: true });
    dr.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    dr.height = 20;
  });

  // ── Performance bar chart (text-based) — rows below CT table
  wsDB.addRow([]);
  const perfRowNum = wsDB.lastRow.number + 1;
  wsDB.mergeCells(perfRowNum, 1, perfRowNum, 10);
  wsDB.getCell(perfRowNum, 1).value     = 'DAILY ACTIVITY OVERVIEW — LAST 14 DAYS';
  wsDB.getCell(perfRowNum, 1).fill      = fill(NAVY2);
  wsDB.getCell(perfRowNum, 1).font      = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
  wsDB.getCell(perfRowNum, 1).alignment = { horizontal: 'center', vertical: 'middle' };
  wsDB.getRow(perfRowNum).height = 20;

  // Header row
  const pvHdrRow = wsDB.addRow(['Date', 'Fitness', 'NoFap', 'Diet', 'GMAT Hrs']);
  pvHdrRow.eachCell({ includeEmpty: true }, cell => {
    cell.fill = fill(NAVY); cell.font = fnt({ bold: true, color: { argb: 'FFFFFFFF' } });
    cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = border();
  });
  pvHdrRow.height = 18;

  const fitMap  = new Map(fitnessData.map(d => [d.date, d]));
  const nfMap   = new Map(nofapData.map(d => [d.date, d]));
  const dietMap = new Map(dietData.map(d => [d.date, d]));
  const gmatMap = new Map(gmatData.map(d => [d.date, d]));

  for (let i = 13; i >= 0; i--) {
    const ds = fakeDate(i);
    const fd = fitMap.get(ds);
    const nd = nfMap.get(ds);
    const gd = gmatMap.get(ds);

    const fitVal  = fd ? (fd.rest ? 'Rest' : fd.workouts.join(', ') || 'Workout') : '—';
    const nfVal   = nd ? (nd.count === 0 ? 'Clean' : `${nd.count} urge(s)`) : '—';
    const dietVal = dietMap.has(ds) ? 'Logged' : '—';
    const gmatVal = gd && gd.hours > 0 ? `${gd.hours}h` : '—';

    const dr = wsDB.addRow([ds, fitVal, nfVal, dietVal, gmatVal]);
    const nfColor = nd ? (nd.count === 0 ? GREEN_BG : RED_BG) : ROW_ALT;
    dr.eachCell({ includeEmpty: true }, cell => {
      cell.fill = fill(i % 2 === 0 ? WHITE : ROW_ALT); cell.font = fnt();
      cell.alignment = { horizontal: 'center', vertical: 'middle' }; cell.border = hBorder();
    });
    if (nd) { dr.getCell(3).fill = fill(nd.count === 0 ? GREEN_BG : RED_BG); }
    if (fd && !fd.rest) dr.getCell(2).fill = fill(GREEN_BG);
    dr.height = 18;
  }

  // ── Final: write file
  const outPath = path.join(__dirname, '..', 'tracker-sample-export.xlsx');
  await wb.xlsx.writeFile(outPath);
  console.log('Written:', outPath);
}

buildWorkbook().catch(err => { console.error(err); process.exit(1); });
