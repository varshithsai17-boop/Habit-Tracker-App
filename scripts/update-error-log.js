const xlsx = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, '..', 'error_fixes_log.xlsx');
const wb = xlsx.readFile(filePath);
const ws = wb.Sheets[wb.SheetNames[0]];

const newRows = [
  [
    'ERROR8',
    '2026-04-09 11:00 IST',
    'FIXED',
    'for sub page headings its too big make it more like the detail part in the image / use the brain image scaled down for no fap / fix the diet icon',
    'Sub-page titles now use title3 size via CSS :has() selector. NoFap tab icon replaced with stroke-based side-profile brain SVG. Diet tab icon replaced with proper fork + knife SVG.',
    'app/globals.css\ncomponents/layout/BottomNav.js',
    'Sub-page title: Added .page-header:has(.btn-ghost) .page-title rule — any back-button page auto-inherits title3 sizing (20px, weight 600) without modifying individual files. NoFap brain: fill=none stroke=currentColor strokeWidth=1.35 with outer cortex path, 5 gyri lines, brain stem. Diet icon: fork built with 3 rect tines + handle rect; knife with tapered blade path + handle rect.'
  ],
  [
    'ERROR9',
    '2026-04-09 11:30 IST',
    'FIXED',
    'edit and delete icons for gmat and fitness subpages are still the same make it like the ingredients page one',
    'Replaced emoji pencil/trash with Icon SVGs on GMAT categories, fitness workouts, and goals pages. Consistent with ingredients page.',
    'app/(app)/fitness/workouts/page.js\napp/(app)/gmat/categories/page.js\napp/(app)/goals/page.js',
    'Each page had Icon import added. Pencil emoji replaced with <Icon name="pencil" size={15} color="var(--ios-blue)" />, trash emoji replaced with <Icon name="trash" size={15} color="var(--ios-red)" />. Placed inside btn-ghost / btn-danger buttons matching the ingredients page pattern.'
  ],
  [
    'ERROR10',
    '2026-04-09 12:00 IST',
    'FIXED',
    'see this is how it looks (screenshot: invisible inputs in dark mode + black spinner arrows on number inputs)',
    'Fixed dark mode input backgrounds (was same color as card background, inputs invisible). Hid number input spinner arrows which appeared as black squares in dark mode.',
    'app/globals.css',
    'Root cause 1: .input background was var(--bg-secondary) = #1C1C1E in dark mode, same as card — inputs invisible. Fix: changed to var(--fill-tertiary) which is slightly lighter. Root cause 2: number input spinner arrows visible as dark rectangles. Fix: -webkit-inner-spin-button/-webkit-outer-spin-button { -webkit-appearance: none } and input[type=number] { -moz-appearance: textfield }.'
  ],
  [
    'ERROR11',
    '2026-04-09 12:30 IST',
    'FIXED',
    'viewport zoom on mobile iOS — inputs cause page zoom when tapped',
    'Moved viewport config from deprecated metadata.viewport to generateViewport() export. Set maximumScale=1. Fixed ios-search-input font-size to 16px to prevent iOS auto-zoom on focus.',
    'app/layout.js\napp/globals.css',
    'Next.js 14+ deprecates metadata.viewport — moved to generateViewport() returning { width: device-width, initialScale: 1, maximumScale: 1, userScalable: false }. iOS auto-zooms inputs with font-size < 16px — changed .ios-search-input from 15px to 16px to cross the threshold.'
  ],
  [
    'ERROR12',
    '2026-04-10 10:00 IST',
    'FIXED',
    'for analytics i want the following changes: [full redesign of all 4 analytics dashboards with specific chart types, colors, and data breakdowns per tracker]',
    'Full rewrite of all 4 analytics pages. Diet: ComposedChart calories+7d avg, multi-line macros, macro donut, water line, ranked meal list. Fitness: calendar heatmap, monthly comparison, workout frequency. NoFap: daily count + trend line, name-keyed pie, weekday frequency. GMAT: stacked bar chart per category per day.',
    'app/(app)/diet/analytics/page.js\napp/(app)/fitness/analytics/page.js\napp/(app)/nofap/analytics/page.js\napp/(app)/gmat/analytics/page.js',
    'Diet: ComposedChart (Bar+Line) for calories with 7-day rolling avg. Macro colors: protein=#FFCC00, carbs=#007AFF, fat=#FF3B30 consistent across line chart and donut Cells. Most eaten meals as ranked iOS list with gold/silver/purple badges. Fitness: calendar heatmap as 7-column CSS grid, Mon-aligned via (startDate.getDay()+6)%7 padding, capped at min(period,42) days. NoFap: PIE_COLORS = { Clean: #34C759, Relapse: #FF3B30 } name-keyed so colors never flip when cleanDays=0. Weekday bars colored by avg value using Cell. GMAT: dynamic <Bar stackId=a> per categoryNames array; catsByEntry map per entry_id; top bar radius=[4,4,0,0]. All pages: removed flame/star emoji from streak stats.'
  ],
  [
    'E1',
    '2026-04-11 15:00 IST',
    'FIXED',
    'When i add ingredients - the macros textboxes go out of the screen still they dont fit',
    'Added width: 100%; min-width: 0 to .input class so inputs respect CSS grid column boundaries and stop overflowing.',
    'app/globals.css',
    'Root cause: CSS grid cells only enforce size on children if min-width is 0 (default is auto which allows overflow). width: 100% fills the column width; min-width: 0 prevents the default auto behavior from allowing overflow. The macro inputs are in a 2-column grid so each input was overflowing into the adjacent column.'
  ],
  [
    'U1',
    '2026-04-11 15:05 IST',
    'DONE',
    'in more tab emojis arent fixed',
    'Replaced emoji icons in More page (brain/chart/robot/target/gear emojis) with Icon SVG components using tracker-appropriate colors.',
    'app/(app)/more/page.js\napp/(app)/more/more.module.css',
    'moreItems array updated: iconName and iconColor props replace emoji icon strings. NoFap=brain(purple), Analytics=chart.bar(blue), AI=sparkles(orange), Goals=target(red), Settings=gearshape(gray). .rowIcon CSS updated from font-size:24px text-align:center to display:flex align-items:center justify-content:center so SVGs center properly.'
  ],
  [
    'U2',
    '2026-04-11 15:06 IST',
    'DONE',
    'When I add dish dont keep option to create new reusable dish as that already exits and only keep custom (one time)',
    'Removed "Create New Dish (Reusable)" button from the diet dish picker sheet. Only "Quick Custom (One-time)" remains.',
    'app/(app)/diet/page.js',
    'The sheetActions div had two buttons. Removed the "Create New Dish (Reusable)" button entirely — that flow still exists at /diet/meals sub-page for managing saved dishes. Sheet now only shows the quick custom option for adding one-time dishes directly to the daily log entry.'
  ],
  [
    'U3',
    '2026-04-11 15:10 IST',
    'DONE',
    'Any new save, delete, update - give the notif that it is saved, updated etc',
    'Added toast notification for save/update/delete across 5 pages: diet ingredients, diet meals (dishes), fitness workouts, gmat categories, goals.',
    'app/(app)/diet/ingredients/page.js\napp/(app)/diet/meals/page.js\napp/(app)/fitness/workouts/page.js\napp/(app)/gmat/categories/page.js\napp/(app)/goals/page.js',
    'Each page: const [toast, setToast] = useState(""); const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2200); }. Toast render at top of page div: {toast && <div className="toast">{toast}</div>}. Messages: insert=Saved, update=Updated, delete=Deleted. Uses existing .toast CSS in globals.css (fixed bottom above nav, dark pill, 2.2s auto-dismiss).'
  ]
];

const lastRow = xlsx.utils.decode_range(ws['!ref']).e.r;

newRows.forEach((row, i) => {
  row.forEach((cell, j) => {
    const cellRef = xlsx.utils.encode_cell({ r: lastRow + 1 + i, c: j });
    ws[cellRef] = { v: cell, t: 's' };
  });
});

const range = xlsx.utils.decode_range(ws['!ref']);
range.e.r = lastRow + newRows.length;
ws['!ref'] = xlsx.utils.encode_range(range);

xlsx.writeFile(wb, filePath);
console.log('Done — added ' + newRows.length + ' rows. Total rows now: ' + (lastRow + 1 + newRows.length));
