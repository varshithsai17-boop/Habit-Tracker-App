/**
 * Error Fixes Log — Excel Generator
 * 
 * Run: node scripts/generate-error-log.js
 * Outputs: error_fixes_log.xlsx in the project root
 * 
 * Add new errors to the `errors` array and re-run to update.
 */

const XLSX = require('xlsx');
const path = require('path');

const errors = [
  {
    code: 'ERROR1',
    dateFixed: '2026-04-07 13:50 IST',
    status: 'FIXED',
    prompt: 'ERROR1 is the fact that there are no back buttons anywhere to go to the previous page',
    summary: 'Added "← Back" Link buttons to all 6 sub-pages to navigate back to their parent tracker page.',
    filesChanged: [
      'app/(app)/fitness/workouts/page.js',
      'app/(app)/diet/ingredients/page.js',
      'app/(app)/diet/meals/page.js',
      'app/(app)/gmat/categories/page.js',
      'app/(app)/analytics/ai/page.js',
      'app/(app)/settings/reminders/page.js',
    ].join('\n'),
    details: 'Each sub-page now imports next/link and renders a Link component with href pointing to the parent route (e.g. /fitness/workouts → /fitness). The back button is placed inside the page-header div before the h1 title with class "btn btn-ghost btn-sm".',
  },
  {
    code: 'ERROR2',
    dateFixed: '2026-04-07 14:13 IST',
    status: 'FIXED',
    prompt: 'ERROR2: Add option to delete dishes and edit and also create temporary custom dishes for a single meal. for this one time custom dish we can either choose ingredients or enter direct macros',
    summary: 'Added delete button on saved dishes in picker, and a "Quick Custom (One-time)" option for direct macro entry without saving a template.',
    filesChanged: 'app/(app)/diet/page.js',
    details: 'Dish picker modal now has 3 options: (1) Pick from saved dishes — each dish card now has a 🗑️ delete button that soft-deletes the template (sets is_active=false). (2) "Create New Dish (Reusable)" — existing flow to build a dish from ingredients and save as template. (3) "Quick Custom (One-time)" — new flow where user enters a name and direct macros (calories/protein/carbs/fat) without needing ingredients. The custom dish is added to the daily log with is_custom=true and meal_template_id=null. New state variables: showCustomDish, customName, customMacros. New functions: addCustomDish(), deleteTemplate().',
  },
  {
    code: 'ERROR3',
    dateFixed: '2026-04-07 14:54 IST',
    status: 'FIXED',
    prompt: 'ERROR3: either add an autosave or if thats not possible when leaving entries unfinished add a standard are u sure u want to leave with save and discard. also when adding new categories/workouts/ingredients it shouldnt delete the updates in the entry currently.',
    summary: 'Created a global UnsavedChangesProvider context. BottomNav and Sidebar now show "Discard and leave?" confirmation dialog before navigating when changes are unsaved. Browser tab close also triggers beforeunload.',
    filesChanged: [
      'lib/hooks/useUnsavedChanges.js (NEW)',
      'components/layout/AuthLayout.js',
      'components/layout/BottomNav.js',
      'components/layout/Sidebar.js',
      'app/(app)/fitness/page.js',
      'app/(app)/diet/page.js',
      'app/(app)/gmat/page.js',
      'app/(app)/nofap/page.js',
    ].join('\n'),
    details: 'Initial approach using beforeunload + per-page guards failed because Next.js App Router client-side Link navigation does not trigger beforeunload. Rewrote as a global React Context (UnsavedChangesProvider) wrapping AuthLayout. The context provides setDirty(bool) and confirmNavigation(). Each tracker page calls setDirty(true) on any user interaction (toggling workouts, changing count, editing remarks, adjusting water slider, adding dishes, selecting tags/categories) and setDirty(false) on successful save. BottomNav and Sidebar intercept all <a> onClick events, calling confirmNavigation() which returns window.confirm() result when dirty. beforeunload event is also registered for browser close/refresh protection.',
  },
  {
    code: 'ERROR4',
    dateFixed: '2026-04-07 16:31 IST',
    status: 'FIXED',
    prompt: 'in the mobile UI the more button at the bottom leads to no fap and there is no no fap button add a no fap button and a more feature as well. also make the errorr fixes more complex (add to an excel and store locally) add date and time of fix, detailed fix summary and exact prompt used for the error',
    summary: 'Added dedicated NoFap button to BottomNav. Created /more page with links to Analytics, AI Analysis, Goals, Settings. Built Excel error log system.',
    filesChanged: [
      'components/layout/BottomNav.js',
      'components/layout/BottomNav.module.css',
      'app/(app)/more/page.js (NEW)',
      'app/(app)/more/more.module.css (NEW)',
      'scripts/generate-error-log.js (NEW)',
    ].join('\n'),
    details: 'BottomNav now has 6 items: Home, Fitness, No Fap, Diet, GMAT, More. NoFap has its own dedicated tab. "More" navigates to /more (a new page) instead of /nofap. More page shows cards linking to Analytics, AI Analysis, Goals, Settings with icons and descriptions. CSS adjusted: reduced navItem min-width from 56px to 44px and padding from space-3 to space-2 to fit 6 items. Excel error log generated via Node.js script using SheetJS with columns: Error Code, Date & Time Fixed, Status, User Prompt, Fix Summary, Files Changed, Detailed Notes.',
  },
  {
    code: 'ERROR5',
    dateFixed: '2026-04-07 16:44 IST',
    status: 'FIXED',
    prompt: 'ERROR 5 add an option to delete entries',
    summary: 'Added a "🗑️ Delete Entry" button to all 4 tracker pages that appears when an existing entry is loaded. Deleting cascade-removes all related join table rows before deleting the main entry.',
    filesChanged: [
      'app/(app)/fitness/page.js',
      'app/(app)/diet/page.js',
      'app/(app)/nofap/page.js',
      'app/(app)/gmat/page.js',
    ].join('\n'),
    details: 'Each tracker page gets a handleDelete() async function. Flow: (1) Guard: returns if no existingEntry. (2) Confirmation: window.confirm("Delete this entry? This cannot be undone."). (3) Cascade delete: removes all join table rows first (fitness_entry_workouts + fitness_entry_tags for Fitness; diet_entry_meals for Diet; nofap_entry_tags for NoFap; gmat_entry_categories + gmat_entry_tags for GMAT). (4) Deletes the main entry row. (5) Resets dirty state and reloads data. The delete button is a full-width btn-danger that only renders when existingEntry is truthy, positioned directly below the save/update button with reduced spacing between them.',
  },
  {
    code: 'ERROR6',
    dateFixed: '2026-04-07 18:25 IST',
    status: 'FIXED',
    prompt: 'the ingredients UI is messed up in phone',
    summary: 'Fixed mobile responsive layout for ingredients page — grid-4 now shows 2 columns on phones, ingredient cards use flex-wrap for macros.',
    filesChanged: [
      'app/globals.css',
      'app/(app)/diet/ingredients/page.js',
    ].join('\n'),
    details: 'Root cause: .grid-4 CSS class forced 4 columns at all screen sizes. Fix: Changed all grids to stack 1-col on phones (<400px), 2-col on medium, full on desktop.',
  },
  {
    code: 'ERROR7',
    dateFixed: '2026-04-07 18:47 IST',
    status: 'FIXED',
    prompt: 'ERROR 6: add analytics page for each tracker, make it like a dashboard. add things like total macros in that time period, daily avg over that time period, graphs for the same etc and add as much detail as you can',
    summary: 'Created 4 analytics dashboard pages with Recharts: Fitness (workout frequency, weekly volume, streaks), Diet (daily calories, macro split, water intake, top dishes), NoFap (daily count, clean rate, streaks, weekly trend), GMAT (study hours, category breakdown, weekly volume, top days). All with time period selector (7d/14d/30d/90d/All).',
    filesChanged: [
      'app/(app)/fitness/analytics/page.js (NEW)',
      'app/(app)/diet/analytics/page.js (NEW)',
      'app/(app)/nofap/analytics/page.js (NEW)',
      'app/(app)/gmat/analytics/page.js (NEW)',
      'app/(app)/analytics.module.css (NEW)',
      'app/(app)/fitness/page.js',
      'app/(app)/diet/page.js',
      'app/(app)/nofap/page.js',
      'app/(app)/gmat/page.js',
      'app/globals.css',
    ].join('\n'),
    details: 'Installed recharts. Created shared analytics.module.css with responsive stat cards, chart containers, and period selector pills. Each analytics page fetches data from Supabase with date range filters and renders stat cards + Recharts charts. Also fixed grid CSS: grid-2 and grid-4 now default to 1-col on phones (<400px) and expand with breakpoints. Added 📊 link in each tracker page header.',
  },
];

// Build worksheet data
const headers = ['Error Code', 'Date & Time Fixed', 'Status', 'User Prompt', 'Fix Summary', 'Files Changed', 'Detailed Notes'];
const rows = errors.map(e => [e.code, e.dateFixed, e.status, e.prompt, e.summary, e.filesChanged, e.details]);

const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);

// Set column widths
ws['!cols'] = [
  { wch: 12 },   // Error Code
  { wch: 22 },   // Date  
  { wch: 8 },    // Status
  { wch: 60 },   // Prompt
  { wch: 60 },   // Summary
  { wch: 45 },   // Files
  { wch: 80 },   // Details
];

const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Error Fixes Log');

const outPath = path.join(__dirname, '..', 'error_fixes_log.xlsx');
XLSX.writeFile(wb, outPath);
console.log(`✅ Error log saved to: ${outPath}`);
