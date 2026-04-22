import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

// ─── Palette ──────────────────────────────────────────────────────────────────
const NAVY    = '0D1B2A';
const NAVY2   = '1E3A5F';
const ROW_ALT = 'F2F4F7';
const SECT_BG = 'E8ECF2';
const GREEN_BG = 'E6F9ED'; const GREEN_FG = '1B5E20';
const RED_BG   = 'FDECEA'; const RED_FG   = 'B71C1C';
const AMBER_BG = 'FFF8E1'; const AMBER_FG = 'B45309';
const BORDER   = 'C8CFD8';
const TAB = { fitness:'0047AB', nofap:'5B21B6', diet:'15803D', gmat:'B45309', dash:'0D1B2A' };

// ─── Cell helpers ─────────────────────────────────────────────────────────────
const fl  = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + argb } });
const fnt = (o={}) => ({ name:'Calibri', size:10, ...o });
const bdr = (s='thin') => { const b = { style:s, color:{argb:'FF'+BORDER} }; return {top:b,bottom:b,left:b,right:b}; };
const hbdr = () => ({ bottom:{ style:'thin', color:{argb:'FF'+BORDER} } });

function sectionTitle(ws, text, ncols, rowNum) {
  ws.mergeCells(rowNum, 1, rowNum, ncols);
  const c = ws.getCell(rowNum, 1);
  c.value = text.toUpperCase();
  c.fill  = fl(NAVY2);
  c.font  = fnt({ bold:true, color:{argb:'FFFFFFFF'}, size:10 });
  c.alignment = { vertical:'middle', horizontal:'left', indent:1 };
  ws.getRow(rowNum).height = 20;
}

function applyHeader(row, color = NAVY) {
  row.eachCell({ includeEmpty:true }, cell => {
    cell.fill      = fl(color);
    cell.font      = fnt({ bold:true, color:{argb:'FFFFFFFF'} });
    cell.alignment = { vertical:'middle', horizontal:'center' };
    cell.border    = bdr();
  });
  row.height = 20;
}

function applyData(row, bg = null, isAlt = false) {
  const bg2 = bg || (isAlt ? ROW_ALT : 'FFFFFF');
  row.eachCell({ includeEmpty:true }, cell => {
    if (!cell.fill?.fgColor?.argb || cell.fill.fgColor.argb === 'FF000000')
      cell.fill = fl(bg2);
    if (!cell.font?.bold) cell.font = fnt();
    cell.border    = hbdr();
    if (!cell.alignment) cell.alignment = { vertical:'middle' };
  });
  row.height = 18;
}

function kvRow(ws, label, value, rowNum, valColor = null) {
  const lc = ws.getCell(rowNum, 1);
  const vc = ws.getCell(rowNum, 2);
  lc.value = label;
  vc.value = value;
  lc.fill  = fl(SECT_BG); vc.fill = fl('FFFFFF');
  lc.font  = fnt({ color:{argb:'FF444444'} });
  vc.font  = fnt({ bold:true, color:{argb:'FF'+(valColor||NAVY)} });
  lc.alignment = { vertical:'middle', horizontal:'left', indent:1 };
  vc.alignment = { vertical:'middle', horizontal:'right', indent:1 };
  lc.border = hbdr(); vc.border = hbdr();
  ws.getRow(rowNum).height = 18;
}

// Formula KV — shows a live formula in the value cell
function kvFormula(ws, label, formula, rowNum, valColor = null) {
  const lc = ws.getCell(rowNum, 1);
  const vc = ws.getCell(rowNum, 2);
  lc.value = label;
  vc.value = { formula };
  lc.fill  = fl(SECT_BG); vc.fill = fl('FFFFFF');
  lc.font  = fnt({ color:{argb:'FF444444'} });
  vc.font  = fnt({ bold:true, color:{argb:'FF'+(valColor||NAVY)} });
  lc.alignment = { vertical:'middle', horizontal:'left', indent:1 };
  vc.alignment = { vertical:'middle', horizontal:'right', indent:1 };
  lc.border = hbdr(); vc.border = hbdr();
  ws.getRow(rowNum).height = 18;
}

function sheetTitle(ws, title, subtitle, ncols) {
  ws.mergeCells(1, 1, 1, ncols);
  const tc = ws.getCell('A1');
  tc.value = title; tc.fill = fl(NAVY);
  tc.font  = fnt({ bold:true, size:14, color:{argb:'FFFFFFFF'} });
  tc.alignment = { horizontal:'center', vertical:'middle' };
  ws.getRow(1).height = 36;
  ws.mergeCells(2, 1, 2, ncols);
  const sc = ws.getCell('A2');
  sc.value = subtitle; sc.fill = fl(SECT_BG);
  sc.font  = fnt({ italic:true, color:{argb:'FF888888'} });
  sc.alignment = { horizontal:'center', vertical:'middle' };
  ws.getRow(2).height = 18;
}

const monthLabel = mk => new Date(mk+'-01').toLocaleString('en-US',{month:'short',year:'2-digit'});
const monthKey   = d  => d.slice(0,7);

export async function POST(request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { startDate, endDate } = await request.json();

    // ── Fetch all data ─────────────────────────────────────────────────────────
    const [
      { data: fitnessRaw },
      { data: fitnessWorkoutsRaw },
      { data: fitnessTagsRaw },
      { data: nofapRaw },
      { data: nofapTagsRaw },
      { data: dietRaw },
      { data: dietMealsRaw },
      { data: gmatRaw },
      { data: gmatCatsRaw },
    ] = await Promise.all([
      supabase.from('fitness_entries')
        .select('id, date, rest_day, remarks')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate).order('date'),
      supabase.from('fitness_entry_workouts')
        .select('entry_id, workout_types(name)')
        .in('entry_id',
          (await supabase.from('fitness_entries').select('id').eq('user_id', user.id)
            .gte('date', startDate).lte('date', endDate)).data?.map(r=>r.id) || []
        ),
      supabase.from('fitness_entry_tags')
        .select('entry_id, tags(name)')
        .in('entry_id',
          (await supabase.from('fitness_entries').select('id').eq('user_id', user.id)
            .gte('date', startDate).lte('date', endDate)).data?.map(r=>r.id) || []
        ),
      supabase.from('nofap_entries')
        .select('id, date, count, remarks')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate).order('date'),
      supabase.from('nofap_entry_tags')
        .select('entry_id, tags(name)')
        .in('entry_id',
          (await supabase.from('nofap_entries').select('id').eq('user_id', user.id)
            .gte('date', startDate).lte('date', endDate)).data?.map(r=>r.id) || []
        ),
      supabase.from('diet_entries')
        .select('id, date, water_ml, remarks')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate).order('date'),
      supabase.from('diet_entry_meals')
        .select('id, diet_entry_id, meal_name, diet_entry_meal_ingredients(calories, protein, carbs, fat)')
        .in('diet_entry_id',
          (await supabase.from('diet_entries').select('id').eq('user_id', user.id)
            .gte('date', startDate).lte('date', endDate)).data?.map(r=>r.id) || []
        ),
      supabase.from('gmat_entries')
        .select('id, date, hours_studied, remarks')
        .eq('user_id', user.id).gte('date', startDate).lte('date', endDate).order('date'),
      supabase.from('gmat_entry_categories')
        .select('entry_id, hours, gmat_categories(name)')
        .in('entry_id',
          (await supabase.from('gmat_entries').select('id').eq('user_id', user.id)
            .gte('date', startDate).lte('date', endDate)).data?.map(r=>r.id) || []
        ),
    ]);

    // ── Build lookup maps ──────────────────────────────────────────────────────
    const fitWByEntry = {};
    (fitnessWorkoutsRaw||[]).forEach(w => {
      if (!fitWByEntry[w.entry_id]) fitWByEntry[w.entry_id] = [];
      const n = w.workout_types?.name; if (n) fitWByEntry[w.entry_id].push(n);
    });
    const fitTByEntry = {};
    (fitnessTagsRaw||[]).forEach(t => {
      if (!fitTByEntry[t.entry_id]) fitTByEntry[t.entry_id] = [];
      const n = t.tags?.name; if (n) fitTByEntry[t.entry_id].push(n);
    });
    const nfTByEntry = {};
    (nofapTagsRaw||[]).forEach(t => {
      if (!nfTByEntry[t.entry_id]) nfTByEntry[t.entry_id] = [];
      const n = t.tags?.name; if (n) nfTByEntry[t.entry_id].push(n);
    });
    const dietMByEntry = {};
    (dietMealsRaw||[]).forEach(m => {
      if (!dietMByEntry[m.diet_entry_id]) dietMByEntry[m.diet_entry_id] = [];
      dietMByEntry[m.diet_entry_id].push(m);
    });
    const gmatCByEntry = {};
    (gmatCatsRaw||[]).forEach(c => {
      if (!gmatCByEntry[c.entry_id]) gmatCByEntry[c.entry_id] = [];
      gmatCByEntry[c.entry_id].push(c);
    });

    // ── Aggregate diet data per entry ──────────────────────────────────────────
    const dietAgg = (dietRaw||[]).map(e => {
      let cal=0, prot=0, carb=0, fat=0, meals=0;
      const mealNames = [];
      (dietMByEntry[e.id]||[]).forEach(m => {
        meals++;
        mealNames.push(m.meal_name);
        (m.diet_entry_meal_ingredients||[]).forEach(i => {
          cal  += Number(i.calories)||0; prot += Number(i.protein)||0;
          carb += Number(i.carbs)||0;   fat  += Number(i.fat)||0;
        });
      });
      return { ...e, cal:Math.round(cal), prot:Math.round(prot), carb:Math.round(carb),
        fat:Math.round(fat), mealCount:meals, mealNames:mealNames.join(', ') };
    });

    const fitness = fitnessRaw || [];
    const nofap   = nofapRaw   || [];
    const diet    = dietAgg;
    const gmat    = gmatRaw    || [];

    // ── Workbook ───────────────────────────────────────────────────────────────
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Tracker App'; wb.created = new Date();

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 1 — FITNESS_LOG
    // ════════════════════════════════════════════════════════════════════════════
    const wsFit = wb.addWorksheet('FITNESS_LOG', { tabColor:{argb:'FF'+TAB.fitness} });
    wsFit.views = [{ state:'frozen', ySplit:1 }];
    const fitColWidths = [14,12,10,14,13,34,15,22,30];
    fitColWidths.forEach((w,i) => { wsFit.getColumn(i+1).width = w; });

    const fitHdr = wsFit.addRow(['Date','Weekday','Week #','Month','Type','Workouts','Workout Count','Tags','Remarks']);
    applyHeader(fitHdr, NAVY);
    wsFit.autoFilter = { from:'A1', to:{ row:1, column:9 } };

    fitness.forEach((d, i) => {
      const r = i + 2;
      const workouts = (fitWByEntry[d.id]||[]).join(', ');
      const tags     = (fitTByEntry[d.id]||[]).join(', ');
      const row = wsFit.addRow([
        d.date,
        { formula:`=TEXT(A${r},"DDD")` },
        { formula:`=WEEKNUM(A${r},2)` },
        { formula:`=TEXT(A${r},"MMM YYYY")` },
        d.rest_day ? 'Rest' : 'Workout',
        workouts,
        { formula:`=IF(E${r}="Workout",IF(F${r}="",0,LEN(F${r})-LEN(SUBSTITUTE(F${r},",",""))+1),0)` },
        tags,
        d.remarks || '',
      ]);
      const bg = d.rest_day ? 'D6E8FF' : (i%2===0 ? 'FFFFFF' : ROW_ALT);
      applyData(row, bg);
      row.getCell(5).font = fnt({ bold:true, color:{argb:'FF'+(d.rest_day?'1D4ED8':GREEN_FG)} });
      row.getCell(1).numFmt = 'yyyy-mm-dd';
    });

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 2 — NOFAP_LOG
    // ════════════════════════════════════════════════════════════════════════════
    const wsNF = wb.addWorksheet('NOFAP_LOG', { tabColor:{argb:'FF'+TAB.nofap} });
    wsNF.views = [{ state:'frozen', ySplit:1 }];
    [14,12,10,14,14,12,22,30].forEach((w,i) => { wsNF.getColumn(i+1).width = w; });

    const nfHdr = wsNF.addRow(['Date','Weekday','Week #','Month','Urge Count','Status','Tags','Remarks']);
    applyHeader(nfHdr, NAVY);
    wsNF.autoFilter = { from:'A1', to:{ row:1, column:8 } };

    nofap.forEach((d, i) => {
      const r = i + 2;
      const row = wsNF.addRow([
        d.date,
        { formula:`=TEXT(A${r},"DDD")` },
        { formula:`=WEEKNUM(A${r},2)` },
        { formula:`=TEXT(A${r},"MMM YYYY")` },
        d.count,
        { formula:`=IF(E${r}=0,"Clean","Relapse")` },
        (nfTByEntry[d.id]||[]).join(', '),
        d.remarks || '',
      ]);
      const bg = d.count===0 ? GREEN_BG : d.count===1 ? AMBER_BG : RED_BG;
      applyData(row, bg);
      row.getCell(6).font = fnt({ bold:true, color:{argb:'FF'+(d.count===0?GREEN_FG:RED_FG)} });
      row.getCell(1).numFmt = 'yyyy-mm-dd';
    });

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 3 — DIET_LOG
    // ════════════════════════════════════════════════════════════════════════════
    const wsDiet = wb.addWorksheet('DIET_LOG', { tabColor:{argb:'FF'+TAB.diet} });
    wsDiet.views = [{ state:'frozen', ySplit:1 }];
    [14,12,10,14,12,13,12,12,13,11,13,12,12,10,40,25].forEach((w,i)=>{ wsDiet.getColumn(i+1).width=w; });

    const dietHdr = wsDiet.addRow([
      'Date','Weekday','Week #','Month',
      'Calories','Protein (g)','Carbs (g)','Fat (g)',
      'Water (ml)','Water (L)',
      'Protein Cal%','Carbs Cal%','Fat Cal%',
      'Meals','Meal Names','Remarks',
    ]);
    applyHeader(dietHdr, NAVY);
    wsDiet.autoFilter = { from:'A1', to:{ row:1, column:16 } };

    diet.forEach((d, i) => {
      const r = i + 2;
      const row = wsDiet.addRow([
        d.date,
        { formula:`=TEXT(A${r},"DDD")` },
        { formula:`=WEEKNUM(A${r},2)` },
        { formula:`=TEXT(A${r},"MMM YYYY")` },
        d.cal,
        d.prot,
        d.carb,
        d.fat,
        d.water_ml || 0,
        { formula:`=I${r}/1000` },
        { formula:`=IF(E${r}>0,ROUND(F${r}*4/E${r}*100,1),0)` },
        { formula:`=IF(E${r}>0,ROUND(G${r}*4/E${r}*100,1),0)` },
        { formula:`=IF(E${r}>0,ROUND(H${r}*9/E${r}*100,1),0)` },
        d.mealCount,
        d.mealNames,
        d.remarks || '',
      ]);
      const bg = d.cal>2700 ? AMBER_BG : (i%2===0 ? 'FFFFFF' : ROW_ALT);
      applyData(row, bg);
      row.getCell(1).numFmt  = 'yyyy-mm-dd';
      row.getCell(10).numFmt = '0.00';
      row.getCell(11).numFmt = '0.0'; row.getCell(12).numFmt = '0.0'; row.getCell(13).numFmt = '0.0';
    });

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 4 — GMAT_LOG
    // ════════════════════════════════════════════════════════════════════════════
    const wsGmat = wb.addWorksheet('GMAT_LOG', { tabColor:{argb:'FF'+TAB.gmat} });
    wsGmat.views = [{ state:'frozen', ySplit:1 }];
    [14,12,10,14,10,12,36,28,18].forEach((w,i)=>{ wsGmat.getColumn(i+1).width=w; });

    const gmatHdr = wsGmat.addRow(['Date','Weekday','Week #','Month','Hours','Minutes','Category Breakdown','Remarks','Cumulative Hours']);
    applyHeader(gmatHdr, NAVY);
    wsGmat.autoFilter = { from:'A1', to:{ row:1, column:9 } };

    gmat.forEach((d, i) => {
      const r = i + 2;
      const catBreak = (gmatCByEntry[d.id]||[])
        .map(c => `${c.gmat_categories?.name||'?'}: ${c.hours}h`).join('; ');
      const row = wsGmat.addRow([
        d.date,
        { formula:`=TEXT(A${r},"DDD")` },
        { formula:`=WEEKNUM(A${r},2)` },
        { formula:`=TEXT(A${r},"MMM YYYY")` },
        Number(d.hours_studied)||0,
        { formula:`=E${r}*60` },
        catBreak,
        d.remarks || '',
        { formula:`=SUM($E$2:E${r})` },
      ]);
      const h = Number(d.hours_studied)||0;
      const bg = h>=3 ? GREEN_BG : h===0 ? RED_BG : (i%2===0?'FFFFFF':ROW_ALT);
      applyData(row, bg);
      row.getCell(1).numFmt = 'yyyy-mm-dd';
      row.getCell(5).numFmt = '0.0'; row.getCell(6).numFmt = '0'; row.getCell(9).numFmt = '0.0';
    });

    // Row count shortcuts for cross-sheet formulas
    const fitEnd  = fitness.length + 1;  // last data row in FITNESS_LOG
    const nfEnd   = nofap.length   + 1;
    const dietEnd = diet.length    + 1;
    const gmatEnd = gmat.length    + 1;

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 5 — FITNESS_ANALYTICS
    // ════════════════════════════════════════════════════════════════════════════
    const wsFA = wb.addWorksheet('FITNESS_ANALYTICS', { tabColor:{argb:'FF'+TAB.fitness} });
    wsFA.views = [{ showGridLines:false }];
    wsFA.getColumn(1).width = 32; wsFA.getColumn(2).width = 20;
    for (let c=3;c<=6;c++) wsFA.getColumn(c).width = 14;

    sheetTitle(wsFA, 'FITNESS — ANALYTICS', `Period: ${startDate} — ${endDate}`, 6);
    let far = 4;

    sectionTitle(wsFA, 'Summary Statistics', 2, far++);
    // All these formulas reference FITNESS_LOG columns live
    kvFormula(wsFA, 'Total Days Logged',   `=COUNTA(FITNESS_LOG!A2:A${fitEnd})`, far++);
    kvFormula(wsFA, 'Workout Days',        `=COUNTIF(FITNESS_LOG!E2:E${fitEnd},"Workout")`, far++, TAB.fitness);
    kvFormula(wsFA, 'Rest Days',           `=COUNTIF(FITNESS_LOG!E2:E${fitEnd},"Rest")`, far++);
    kvFormula(wsFA, 'Consistency Rate',    `=IF(COUNTA(FITNESS_LOG!A2:A${fitEnd})>0,ROUND(COUNTIF(FITNESS_LOG!E2:E${fitEnd},"Workout")/COUNTA(FITNESS_LOG!A2:A${fitEnd})*100,1)&"%","—")`, far++);
    kvFormula(wsFA, 'Total Workouts Logged', `=SUMPRODUCT((FITNESS_LOG!G2:G${fitEnd}))`, far++);
    kvFormula(wsFA, 'Avg Workouts / Week', `=ROUND(COUNTIF(FITNESS_LOG!E2:E${fitEnd},"Workout")/(COUNTA(FITNESS_LOG!A2:A${fitEnd})/7),1)`, far++);
    wsFA.addRow([]); far++;

    // Monthly breakdown — computed from real data
    sectionTitle(wsFA, 'Monthly Breakdown', 5, far);
    wsFA.getRow(far).height = 20; far++;
    const faMhRow = wsFA.addRow(['Month','Workout Days','Rest Days','Total Entries','Workout Rate']);
    applyHeader(faMhRow, NAVY2); far++;

    const monthFit = {};
    fitness.forEach(d => {
      const mk = monthKey(d.date);
      if (!monthFit[mk]) monthFit[mk] = { wd:0, rd:0 };
      d.rest_day ? monthFit[mk].rd++ : monthFit[mk].wd++;
    });
    Object.entries(monthFit).forEach(([mk,v],i) => {
      const total = v.wd+v.rd;
      const rate  = total ? Math.round(v.wd/total*100) : 0;
      const dr = wsFA.addRow([monthLabel(mk), v.wd, v.rd, total, `${rate}%`]);
      dr.eachCell({includeEmpty:true}, cell => {
        cell.fill = fl(i%2===0?'FFFFFF':ROW_ALT); cell.font = fnt();
        cell.alignment = { horizontal:'center', vertical:'middle' }; cell.border = hbdr();
      });
      dr.getCell(5).font = fnt({ bold:true, color:{argb:'FF'+(rate>=70?GREEN_FG:AMBER_FG)} });
      dr.height = 18; far++;
    });
    wsFA.addRow([]); far++;

    // Workout frequency
    sectionTitle(wsFA, 'Workout Type Frequency', 3, far++);
    const faWfRow = wsFA.addRow(['Workout Type','Sessions','Bar']);
    applyHeader(faWfRow, NAVY2); far++;
    wsFA.getColumn(3).width = 28;
    const wfMap = {};
    fitness.forEach(d => (fitWByEntry[d.id]||[]).forEach(w=>{ wfMap[w]=(wfMap[w]||0)+1; }));
    const maxWF = Math.max(...Object.values(wfMap),1);
    Object.entries(wfMap).sort((a,b)=>b[1]-a[1]).forEach(([w,n],i)=>{
      const bar = '█'.repeat(Math.round(n/maxWF*20));
      const dr  = wsFA.addRow([w,n,bar]);
      applyData(dr, i%2===0?'FFFFFF':ROW_ALT);
      dr.eachCell({includeEmpty:true},cell=>{ cell.alignment={horizontal:'center',vertical:'middle'}; });
      dr.getCell(1).alignment = {horizontal:'left',vertical:'middle',indent:1};
      dr.getCell(3).font = fnt({ color:{argb:'FF'+TAB.fitness} });
      dr.height = 18; far++;
    });

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 6 — NOFAP_ANALYTICS
    // ════════════════════════════════════════════════════════════════════════════
    const wsNA = wb.addWorksheet('NOFAP_ANALYTICS', { tabColor:{argb:'FF'+TAB.nofap} });
    wsNA.views = [{ showGridLines:false }];
    wsNA.getColumn(1).width = 32; wsNA.getColumn(2).width = 20;
    for (let c=3;c<=6;c++) wsNA.getColumn(c).width = 14;

    sheetTitle(wsNA, 'NOFAP — ANALYTICS', `Period: ${startDate} — ${endDate}`, 6);
    let nar = 4;

    sectionTitle(wsNA, 'Summary Statistics', 2, nar++);
    kvFormula(wsNA,'Total Days Logged',  `=COUNTA(NOFAP_LOG!A2:A${nfEnd})`, nar++);
    kvFormula(wsNA,'Clean Days',         `=COUNTIF(NOFAP_LOG!F2:F${nfEnd},"Clean")`, nar++, GREEN_FG);
    kvFormula(wsNA,'Relapse Days',       `=COUNTIF(NOFAP_LOG!F2:F${nfEnd},"Relapse")`, nar++, RED_FG);
    kvFormula(wsNA,'Total Urges',        `=SUM(NOFAP_LOG!E2:E${nfEnd})`, nar++);
    kvFormula(wsNA,'Avg Urges / Day',    `=IF(COUNTA(NOFAP_LOG!A2:A${nfEnd})>0,ROUND(SUM(NOFAP_LOG!E2:E${nfEnd})/COUNTA(NOFAP_LOG!A2:A${nfEnd}),2),0)`, nar++);
    kvFormula(wsNA,'Clean Rate',         `=IF(COUNTA(NOFAP_LOG!A2:A${nfEnd})>0,ROUND(COUNTIF(NOFAP_LOG!F2:F${nfEnd},"Clean")/COUNTA(NOFAP_LOG!A2:A${nfEnd})*100,1)&"%","—")`, nar++, GREEN_FG);
    kvFormula(wsNA,'Max Urges (single day)', `=MAX(NOFAP_LOG!E2:E${nfEnd})`, nar++);
    wsNA.addRow([]); nar++;

    sectionTitle(wsNA, 'Monthly Breakdown', 5, nar);
    wsNA.getRow(nar).height = 20; nar++;
    const naMhRow = wsNA.addRow(['Month','Clean Days','Relapse Days','Total Urges','Clean Rate']);
    applyHeader(naMhRow, NAVY2); nar++;
    const monthNF = {};
    nofap.forEach(d => {
      const mk = monthKey(d.date);
      if (!monthNF[mk]) monthNF[mk] = { clean:0, relapse:0, urges:0 };
      if (d.count===0) monthNF[mk].clean++; else { monthNF[mk].relapse++; monthNF[mk].urges+=d.count; }
    });
    Object.entries(monthNF).forEach(([mk,v],i)=>{
      const total = v.clean+v.relapse;
      const cr = total ? Math.round(v.clean/total*100) : 0;
      const dr = wsNA.addRow([monthLabel(mk), v.clean, v.relapse, v.urges, `${cr}%`]);
      dr.eachCell({includeEmpty:true},cell=>{
        cell.fill=fl(i%2===0?'FFFFFF':ROW_ALT); cell.font=fnt();
        cell.alignment={horizontal:'center',vertical:'middle'}; cell.border=hbdr();
      });
      dr.getCell(5).font=fnt({bold:true,color:{argb:'FF'+(cr>=80?GREEN_FG:cr>=50?AMBER_FG:RED_FG)}});
      dr.height=18; nar++;
    });
    wsNA.addRow([]); nar++;

    sectionTitle(wsNA, 'Urge Frequency by Weekday', 3, nar++);
    const naWdRow = wsNA.addRow(['Weekday','Avg Urges','Bar']);
    applyHeader(naWdRow, NAVY2); nar++;
    wsNA.getColumn(3).width = 26;
    const DAY_NAMES=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const wdC=Array(7).fill(0), wdO=Array(7).fill(0);
    nofap.forEach(d=>{
      const dow=new Date(d.date+'T00:00:00').getDay();
      wdC[dow]+=d.count; wdO[dow]++;
    });
    const maxWD=Math.max(...[1,2,3,4,5,6,0].map(dow=>wdO[dow]?wdC[dow]/wdO[dow]:0),0.01);
    [1,2,3,4,5,6,0].forEach((dow,i)=>{
      const avg=wdO[dow]?parseFloat((wdC[dow]/wdO[dow]).toFixed(2)):0;
      const bar=avg>0?'█'.repeat(Math.round(avg/maxWD*15)):'—';
      const dr=wsNA.addRow([DAY_NAMES[dow],avg,bar]);
      applyData(dr,i%2===0?'FFFFFF':ROW_ALT);
      dr.eachCell({includeEmpty:true},cell=>{cell.alignment={horizontal:'center',vertical:'middle'};});
      dr.getCell(1).alignment={horizontal:'left',vertical:'middle',indent:1};
      const col=avg===0?GREEN_FG:avg<1?AMBER_FG:RED_FG;
      dr.getCell(3).font=fnt({color:{argb:'FF'+col}});
      dr.height=18; nar++;
    });

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 7 — DIET_ANALYTICS
    // ════════════════════════════════════════════════════════════════════════════
    const wsDA = wb.addWorksheet('DIET_ANALYTICS', { tabColor:{argb:'FF'+TAB.diet} });
    wsDA.views = [{ showGridLines:false }];
    wsDA.getColumn(1).width = 32; wsDA.getColumn(2).width = 20;
    for (let c=3;c<=8;c++) wsDA.getColumn(c).width = 14;

    sheetTitle(wsDA, 'DIET — ANALYTICS', `Period: ${startDate} — ${endDate}`, 8);
    let dar = 4;

    sectionTitle(wsDA, 'Summary Statistics', 2, dar++);
    // All reference DIET_LOG columns live
    kvFormula(wsDA,'Days Tracked',        `=COUNTA(DIET_LOG!A2:A${dietEnd})`, dar++);
    kvFormula(wsDA,'Avg Calories / Day',  `=IF(COUNTA(DIET_LOG!A2:A${dietEnd})>0,ROUND(AVERAGE(DIET_LOG!E2:E${dietEnd}),0),0)`, dar++);
    kvFormula(wsDA,'Avg Protein (g)',     `=IF(COUNTA(DIET_LOG!A2:A${dietEnd})>0,ROUND(AVERAGE(DIET_LOG!F2:F${dietEnd}),0),0)`, dar++, GREEN_FG);
    kvFormula(wsDA,'Avg Carbs (g)',       `=IF(COUNTA(DIET_LOG!A2:A${dietEnd})>0,ROUND(AVERAGE(DIET_LOG!G2:G${dietEnd}),0),0)`, dar++);
    kvFormula(wsDA,'Avg Fat (g)',         `=IF(COUNTA(DIET_LOG!A2:A${dietEnd})>0,ROUND(AVERAGE(DIET_LOG!H2:H${dietEnd}),0),0)`, dar++);
    kvFormula(wsDA,'Avg Water (L)',       `=IF(COUNTA(DIET_LOG!A2:A${dietEnd})>0,ROUND(AVERAGE(DIET_LOG!I2:I${dietEnd})/1000,2),0)`, dar++);
    kvFormula(wsDA,'Total Calories',      `=SUM(DIET_LOG!E2:E${dietEnd})`, dar++);
    kvFormula(wsDA,'Total Protein (g)',   `=SUM(DIET_LOG!F2:F${dietEnd})`, dar++, GREEN_FG);
    kvFormula(wsDA,'Total Meals Logged',  `=SUM(DIET_LOG!N2:N${dietEnd})`, dar++);
    wsDA.addRow([]); dar++;

    // Macro split
    sectionTitle(wsDA, 'Macro Split — Period Totals', 4, dar++);
    const daMsRow = wsDA.addRow(['Macro','Total (g)','Total Calories','Share (%)']);
    applyHeader(daMsRow, NAVY2); dar++;
    [
      ['Protein', `=SUM(DIET_LOG!F2:F${dietEnd})`, `=SUM(DIET_LOG!F2:F${dietEnd})*4`, GREEN_BG],
      ['Carbs',   `=SUM(DIET_LOG!G2:G${dietEnd})`, `=SUM(DIET_LOG!G2:G${dietEnd})*4`, 'D6E8FF'],
      ['Fat',     `=SUM(DIET_LOG!H2:H${dietEnd})`, `=SUM(DIET_LOG!H2:H${dietEnd})*9`, 'FFF0CC'],
    ].forEach(([name, gFml, calFml, bg], i) => {
      const totalCalFormula = `=SUM(DIET_LOG!F2:F${dietEnd})*4+SUM(DIET_LOG!G2:G${dietEnd})*4+SUM(DIET_LOG!H2:H${dietEnd})*9`;
      const row = wsDA.getRow(dar);
      wsDA.addRow([name, {formula:gFml}, {formula:calFml}, {formula:`=IF((${totalCalFormula})>0,ROUND((${calFml})/(${totalCalFormula})*100,1)&"%","—")`}]);
      const dr = wsDA.lastRow;
      dr.eachCell({includeEmpty:true},cell=>{
        cell.fill=fl(bg); cell.font=fnt(); cell.border=hbdr();
        cell.alignment={horizontal:'center',vertical:'middle'};
      });
      dr.getCell(1).font = fnt({bold:true}); dr.height=18; dar++;
    });
    wsDA.addRow([]); dar++;

    // Monthly averages
    sectionTitle(wsDA, 'Monthly Averages', 7, dar);
    wsDA.getRow(dar).height=20; dar++;
    const daMhRow = wsDA.addRow(['Month','Avg Cal','Avg Protein','Avg Carbs','Avg Fat','Avg Water (L)','Total Meals']);
    applyHeader(daMhRow, NAVY2); dar++;
    const monthDiet = {};
    diet.forEach(d=>{
      const mk=monthKey(d.date);
      if(!monthDiet[mk]) monthDiet[mk]={cal:[],prot:[],carb:[],fat:[],water:[],meals:0};
      monthDiet[mk].cal.push(d.cal); monthDiet[mk].prot.push(d.prot);
      monthDiet[mk].carb.push(d.carb); monthDiet[mk].fat.push(d.fat);
      monthDiet[mk].water.push(d.water_ml||0); monthDiet[mk].meals+=d.mealCount;
    });
    const avg=arr=>arr.length?Math.round(arr.reduce((s,v)=>s+v,0)/arr.length):0;
    Object.entries(monthDiet).forEach(([mk,v],i)=>{
      const dr=wsDA.addRow([monthLabel(mk),avg(v.cal),avg(v.prot),avg(v.carb),avg(v.fat),(avg(v.water)/1000).toFixed(2),v.meals]);
      dr.eachCell({includeEmpty:true},cell=>{
        cell.fill=fl(i%2===0?'FFFFFF':ROW_ALT); cell.font=fnt();
        cell.alignment={horizontal:'center',vertical:'middle'}; cell.border=hbdr();
      });
      dr.height=18; dar++;
    });
    wsDA.addRow([]); dar++;

    // Top meals
    sectionTitle(wsDA, 'Top Meals by Frequency', 3, dar++);
    const daTmRow = wsDA.addRow(['Meal Name','Times Logged','Frequency Bar']);
    applyHeader(daTmRow, NAVY2); dar++;
    wsDA.getColumn(1).width=30; wsDA.getColumn(3).width=26;
    const mealFreq={};
    diet.forEach(d=>d.mealNames.split(', ').filter(Boolean).forEach(m=>{mealFreq[m]=(mealFreq[m]||0)+1;}));
    const maxMF=Math.max(...Object.values(mealFreq),1);
    Object.entries(mealFreq).sort((a,b)=>b[1]-a[1]).slice(0,10).forEach(([m,cnt],i)=>{
      const bar='█'.repeat(Math.round(cnt/maxMF*18));
      const dr=wsDA.addRow([m,cnt,bar]);
      applyData(dr,i%2===0?'FFFFFF':ROW_ALT);
      dr.getCell(1).alignment={vertical:'middle',horizontal:'left',indent:1};
      dr.getCell(2).alignment={vertical:'middle',horizontal:'center'};
      dr.getCell(3).alignment={vertical:'middle',horizontal:'left'};
      dr.getCell(3).font=fnt({color:{argb:'FF'+TAB.diet}});
      dr.height=18; dar++;
    });

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 8 — GMAT_ANALYTICS
    // ════════════════════════════════════════════════════════════════════════════
    const wsGA = wb.addWorksheet('GMAT_ANALYTICS', { tabColor:{argb:'FF'+TAB.gmat} });
    wsGA.views = [{ showGridLines:false }];
    wsGA.getColumn(1).width=32; wsGA.getColumn(2).width=22;
    for (let c=3;c<=7;c++) wsGA.getColumn(c).width=14;

    sheetTitle(wsGA, 'GMAT — ANALYTICS', `Period: ${startDate} — ${endDate}`, 7);
    let gar = 4;

    sectionTitle(wsGA, 'Summary Statistics', 2, gar++);
    kvFormula(wsGA,'Total Days in Period',  `=COUNTA(GMAT_LOG!A2:A${gmatEnd})`, gar++);
    kvFormula(wsGA,'Days Studied',          `=COUNTIF(GMAT_LOG!E2:E${gmatEnd},">"&0)`, gar++, GREEN_FG);
    kvFormula(wsGA,'Days Skipped',          `=COUNTIF(GMAT_LOG!E2:E${gmatEnd},0)`, gar++, RED_FG);
    kvFormula(wsGA,'Study Consistency',     `=IF(COUNTA(GMAT_LOG!A2:A${gmatEnd})>0,ROUND(COUNTIF(GMAT_LOG!E2:E${gmatEnd},">"&0)/COUNTA(GMAT_LOG!A2:A${gmatEnd})*100,1)&"%","—")`, gar++);
    kvFormula(wsGA,'Total Hours Studied',   `=SUM(GMAT_LOG!E2:E${gmatEnd})`, gar++, GREEN_FG);
    kvFormula(wsGA,'Total Minutes Studied', `=ROUND(SUM(GMAT_LOG!E2:E${gmatEnd})*60,0)`, gar++);
    kvFormula(wsGA,'Avg Hours / Day (all)', `=IF(COUNTA(GMAT_LOG!A2:A${gmatEnd})>0,ROUND(SUM(GMAT_LOG!E2:E${gmatEnd})/COUNTA(GMAT_LOG!A2:A${gmatEnd}),2),0)`, gar++);
    kvFormula(wsGA,'Avg Hours / Study Day', `=IF(COUNTIF(GMAT_LOG!E2:E${gmatEnd},">"&0)>0,ROUND(SUM(GMAT_LOG!E2:E${gmatEnd})/COUNTIF(GMAT_LOG!E2:E${gmatEnd},">"&0),2),0)`, gar++);
    kvFormula(wsGA,'Best Single Day (hrs)', `=MAX(GMAT_LOG!E2:E${gmatEnd})`, gar++, GREEN_FG);
    wsGA.addRow([]); gar++;

    // Category breakdown
    sectionTitle(wsGA, 'Category Breakdown', 4, gar++);
    const gaChRow = wsGA.addRow(['Category','Hours','Share (%)','Bar']);
    applyHeader(gaChRow, NAVY2); gar++;
    wsGA.getColumn(4).width=26;
    const catTotals={};
    gmat.forEach(d=>{
      (gmatCByEntry[d.id]||[]).forEach(c=>{
        const nm=c.gmat_categories?.name||'Other';
        catTotals[nm]=parseFloat(((catTotals[nm]||0)+Number(c.hours)).toFixed(1));
      });
    });
    const totalH=Object.values(catTotals).reduce((s,v)=>s+v,0)||1;
    const maxC=Math.max(...Object.values(catTotals),0.01);
    Object.entries(catTotals).sort((a,b)=>b[1]-a[1]).forEach(([cat,h],i)=>{
      const pct=Math.round(h/totalH*100);
      const bar='█'.repeat(Math.round(h/maxC*18));
      const dr=wsGA.addRow([cat,h,`${pct}%`,bar]);
      applyData(dr,i%2===0?'FFFFFF':ROW_ALT);
      dr.eachCell({includeEmpty:true},cell=>{cell.alignment={horizontal:'center',vertical:'middle'};});
      dr.getCell(1).alignment={horizontal:'left',vertical:'middle',indent:1};
      dr.getCell(4).font=fnt({color:{argb:'FF'+TAB.gmat}});
      dr.height=18; gar++;
    });
    wsGA.addRow([]); gar++;

    // Monthly breakdown
    sectionTitle(wsGA, 'Monthly Study Breakdown', 5, gar);
    wsGA.getRow(gar).height=20; gar++;
    const gaMhRow=wsGA.addRow(['Month','Days Studied','Total Hours','Avg Hrs/Day','Cumul. Hours']);
    applyHeader(gaMhRow, NAVY2); gar++;
    const monthGmat={};
    gmat.forEach(d=>{
      const mk=monthKey(d.date);
      if(!monthGmat[mk]) monthGmat[mk]={days:0,hours:0};
      const h=Number(d.hours_studied)||0;
      if(h>0){ monthGmat[mk].days++; monthGmat[mk].hours=parseFloat((monthGmat[mk].hours+h).toFixed(1)); }
    });
    let cumul=0;
    Object.entries(monthGmat).forEach(([mk,v],i)=>{
      cumul=parseFloat((cumul+v.hours).toFixed(1));
      const avgH=v.days?parseFloat((v.hours/v.days).toFixed(2)):0;
      const dr=wsGA.addRow([monthLabel(mk),v.days,v.hours,avgH,cumul]);
      dr.eachCell({includeEmpty:true},cell=>{
        cell.fill=fl(i%2===0?'FFFFFF':ROW_ALT); cell.font=fnt();
        cell.alignment={horizontal:'center',vertical:'middle'}; cell.border=hbdr();
      });
      dr.getCell(5).font=fnt({bold:true,color:{argb:'FF'+TAB.gmat}});
      dr.height=18; gar++;
    });

    // ════════════════════════════════════════════════════════════════════════════
    // SHEET 9 — DASHBOARD
    // ════════════════════════════════════════════════════════════════════════════
    const wsDB = wb.addWorksheet('DASHBOARD', { tabColor:{argb:'FF'+TAB.dash} });
    wsDB.views = [{ showGridLines:false }];
    for (let c=1;c<=10;c++) wsDB.getColumn(c).width=16;
    wsDB.getColumn(1).width=22;

    wsDB.mergeCells('A1:J1');
    const dbT = wsDB.getCell('A1');
    dbT.value='PERSONAL PERFORMANCE DASHBOARD'; dbT.fill=fl(NAVY);
    dbT.font=fnt({bold:true,size:16,color:{argb:'FFFFFFFF'}});
    dbT.alignment={horizontal:'center',vertical:'middle'};
    wsDB.getRow(1).height=40;

    wsDB.mergeCells('A2:J2');
    const dbS=wsDB.getCell('A2');
    dbS.value=`Period: ${startDate} — ${endDate}   |   Generated: ${new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}`;
    dbS.fill=fl(SECT_BG); dbS.font=fnt({italic:true,color:{argb:'FF555555'}});
    dbS.alignment={horizontal:'center',vertical:'middle'};
    wsDB.getRow(2).height=20;
    wsDB.addRow([]);  // row 3

    // KPI blocks — reference analytics sheets with live formulas
    // FITNESS block: cols 1-2, rows 4-10
    // NOFAP block:   cols 3-4
    // DIET block:    cols 5-6
    // GMAT block:    cols 7-8
    const kpiDefs = [
      { label:'FITNESS', color:TAB.fitness, stats:[
        ['Workout Days',   `=FITNESS_ANALYTICS!B5`],
        ['Rest Days',      `=FITNESS_ANALYTICS!B6`],
        ['Consistency',    `=FITNESS_ANALYTICS!B8`],
        ['Avg/Week',       `=FITNESS_ANALYTICS!B9`],
        ['Total Workouts', `=FITNESS_ANALYTICS!B10`],
      ]},
      { label:'NOFAP', color:TAB.nofap, stats:[
        ['Clean Days',     `=NOFAP_ANALYTICS!B5`],
        ['Relapse Days',   `=NOFAP_ANALYTICS!B6`],
        ['Total Urges',    `=NOFAP_ANALYTICS!B7`],
        ['Clean Rate',     `=NOFAP_ANALYTICS!B9`],
        ['Avg Urges/Day',  `=NOFAP_ANALYTICS!B8`],
      ]},
      { label:'DIET', color:TAB.diet, stats:[
        ['Avg Calories',   `=DIET_ANALYTICS!B5`],
        ['Avg Protein',    `=DIET_ANALYTICS!B6`],
        ['Avg Carbs',      `=DIET_ANALYTICS!B7`],
        ['Avg Fat',        `=DIET_ANALYTICS!B8`],
        ['Total Meals',    `=DIET_ANALYTICS!B12`],
      ]},
      { label:'GMAT', color:TAB.gmat, stats:[
        ['Days Studied',   `=GMAT_ANALYTICS!B5`],
        ['Total Hours',    `=GMAT_ANALYTICS!B8`],
        ['Avg Hrs/Day',    `=GMAT_ANALYTICS!B10`],
        ['Study Rate',     `=GMAT_ANALYTICS!B7`],
        ['Best Day',       `=GMAT_ANALYTICS!B12`],
      ]},
    ];

    kpiDefs.forEach((kpi, ki) => {
      const sc = ki*2+1;
      wsDB.mergeCells(4, sc, 4, sc+1);
      const hc=wsDB.getCell(4,sc);
      hc.value=kpi.label; hc.fill=fl(kpi.color);
      hc.font=fnt({bold:true,size:11,color:{argb:'FFFFFFFF'}});
      hc.alignment={horizontal:'center',vertical:'middle'}; hc.border=bdr('medium');
      wsDB.getRow(4).height=24;

      kpi.stats.forEach(([lbl,fml],si)=>{
        const ri=5+si;
        const lc=wsDB.getCell(ri,sc); const vc=wsDB.getCell(ri,sc+1);
        lc.value=lbl; vc.value={formula:fml};
        lc.fill=fl(SECT_BG); vc.fill=fl('FFFFFF');
        lc.font=fnt({color:{argb:'FF555555'},size:10});
        vc.font=fnt({bold:true,size:10,color:{argb:'FF'+kpi.color}});
        lc.alignment={vertical:'middle',horizontal:'left',indent:1};
        vc.alignment={vertical:'middle',horizontal:'right',indent:1};
        lc.border=hbdr(); vc.border=hbdr();
        wsDB.getRow(ri).height=20;
      });
    });

    wsDB.addRow([]);  // row 10 spacer

    // Cross-tracker comparison table
    const ctR=11;
    wsDB.mergeCells(`A${ctR}:H${ctR}`);
    wsDB.getCell(`A${ctR}`).value='CROSS-TRACKER SUMMARY';
    wsDB.getCell(`A${ctR}`).fill=fl(NAVY2);
    wsDB.getCell(`A${ctR}`).font=fnt({bold:true,size:11,color:{argb:'FFFFFFFF'}});
    wsDB.getCell(`A${ctR}`).alignment={horizontal:'center',vertical:'middle'};
    wsDB.getRow(ctR).height=22;

    const ctHdr=wsDB.addRow(['Metric','Fitness','NoFap','Diet','GMAT']);
    applyHeader(ctHdr, NAVY);

    const ctRows=[
      ['Days Tracked',
        {formula:`=COUNTA(FITNESS_LOG!A2:A${fitEnd})`},
        {formula:`=COUNTA(NOFAP_LOG!A2:A${nfEnd})`},
        {formula:`=COUNTA(DIET_LOG!A2:A${dietEnd})`},
        {formula:`=COUNTA(GMAT_LOG!A2:A${gmatEnd})`}],
      ['Active Days',
        {formula:`=COUNTIF(FITNESS_LOG!E2:E${fitEnd},"Workout")`},
        {formula:`=COUNTIF(NOFAP_LOG!F2:F${nfEnd},"Clean")`},
        {formula:`=COUNTA(DIET_LOG!A2:A${dietEnd})`},
        {formula:`=COUNTIF(GMAT_LOG!E2:E${gmatEnd},">"&0)`}],
      ['Consistency',
        {formula:`=IF(COUNTA(FITNESS_LOG!A2:A${fitEnd})>0,ROUND(COUNTIF(FITNESS_LOG!E2:E${fitEnd},"Workout")/COUNTA(FITNESS_LOG!A2:A${fitEnd})*100,0)&"%","—")`},
        {formula:`=IF(COUNTA(NOFAP_LOG!A2:A${nfEnd})>0,ROUND(COUNTIF(NOFAP_LOG!F2:F${nfEnd},"Clean")/COUNTA(NOFAP_LOG!A2:A${nfEnd})*100,0)&"%","—")`},
        '—',
        {formula:`=IF(COUNTA(GMAT_LOG!A2:A${gmatEnd})>0,ROUND(COUNTIF(GMAT_LOG!E2:E${gmatEnd},">"&0)/COUNTA(GMAT_LOG!A2:A${gmatEnd})*100,0)&"%","—")`}],
      ['Key Metric',
        {formula:`=COUNTIF(FITNESS_LOG!E2:E${fitEnd},"Workout")&" workouts"`},
        {formula:`=SUM(NOFAP_LOG!E2:E${nfEnd})&" urges"`},
        {formula:`=IF(COUNTA(DIET_LOG!A2:A${dietEnd})>0,ROUND(AVERAGE(DIET_LOG!E2:E${dietEnd}),0)&" kcal avg","—")`},
        {formula:`=ROUND(SUM(GMAT_LOG!E2:E${gmatEnd}),1)&"h studied"`}],
    ];

    ctRows.forEach((r,i)=>{
      const dr=wsDB.addRow(r);
      dr.eachCell({includeEmpty:true},cell=>{
        cell.fill=fl(i%2===0?'FFFFFF':ROW_ALT); cell.font=fnt();
        cell.alignment={horizontal:'center',vertical:'middle'}; cell.border=hbdr();
      });
      dr.getCell(1).font=fnt({bold:true});
      dr.getCell(1).alignment={vertical:'middle',horizontal:'left',indent:1};
      dr.height=20;
    });

    // ── Write buffer ───────────────────────────────────────────────────────────
    const buffer = await wb.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename=tracker-export-${endDate}.xlsx`,
      },
    });

  } catch (err) {
    console.error('Export error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
