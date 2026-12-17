// @ts-nocheck
// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.
// Typing this file is follow-up work; new code around it is strictly typed.

export var FLOOR_H = 14;
export var LS_KEY = 'campus-it-readiness:v1';
var lsKeyNow = LS_KEY;
/** The browser-storage key for the app data. ?map=<name> uses its own key, so a single map doesn't overwrite the full set. */
export function lsKey() { return lsKeyNow; }
export function setLsKey(k) { lsKeyNow = k; }
export var LOOK_KEY = 'campus-it-readiness:look';
export var ADDVIEW_KEY = 'campus-it-readiness:add-view';
// Demo maps built into this file, so their tabs show even without the demomap folder (for example in the design).
export var TR_KEY = 'campus-it-readiness:traffic';
export var STAT = {
  ready:    { label: 'IT ready',    text: '#1E6B4E', soft: '#E6F0EB', roof: '#4E9A7C', edge: '#3A7F64' },
  progress: { label: 'In progress', text: '#285A99', soft: '#E6EDF6', roof: '#6F95C6', edge: '#5379AD' },
  blocked:  { label: 'Blocked',     text: '#A4461C', soft: '#F7EAE2', roof: '#D4774A', edge: '#B85E33' },
  none:     { label: 'Not started', text: '#4A5565', soft: '#EEF0F3', roof: '#C3C9D1', edge: '#A7AFBA' }
};
export var STAT_ORDER = ['ready', 'progress', 'blocked', 'none'];
export var TYPE_KEY = { 'Fab': 'fab', 'Office': 'office', 'Utility': 'util', 'Data center': 'dc', 'Warehouse': 'wh', 'Lab / test': 'lab', 'Support': 'sup' };
export var TYPE_TONE = { fab: [30, 7, 5], office: [208, 30, -9], util: [210, 7, -7], dc: [218, 16, -36], wh: [38, 12, -3], lab: [195, 10, -1], sup: [32, 14, 2] };
export var TYPE_LIST = [
  { label: 'Fab', hint: 'Windowless panels, rooftop exhaust fans' },
  { label: 'Office', hint: 'Glass curtain wall' },
  { label: 'Utility', hint: 'Corrugated metal, cooling towers' },
  { label: 'Data center', hint: 'Dark louvred walls, rooftop units' },
  { label: 'Warehouse', hint: 'Ribbed roof, loading doors' },
  { label: 'Lab / test', hint: 'Ribbon windows' },
  { label: 'Support', hint: 'Plain walls, small windows' }
];
export var CAR_COLORS = ['#2F5D9C', '#C4473A', '#E8E4DA', '#3C4452', '#D9A62E', '#7A8794', '#1E6B4E'];
export var SPEED = { car: { slow: 40, normal: 70, fast: 120 }, person: { slow: 6, normal: 10, fast: 16 } };
export function hashN(str) { var h = 0; str = String(str); for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }
export var BSTATE_LABEL = { construction: 'Under construction', built: 'Built, not yet in use', operation: 'In operation' };
export var TRANCHE_MONTHS = [24, 18, 17, 12, 1];
export var BSTAT = {
  done: { label: 'Fully paid', text: '#1E6B4E', roof: '#4E9A7C', edge: '#3A7F64' },
  ok:   { label: 'On track', text: '#285A99', roof: '#6F95C6', edge: '#5379AD' },
  late: { label: 'Late tranche', text: '#7A4D0B', roof: '#D9A441', edge: '#B7861F' },
  over: { label: 'Over budget', text: '#A4461C', roof: '#D4774A', edge: '#B85E33' },
  none: { label: 'Not set', text: '#4A5565', roof: '#C3C9D1', edge: '#A7AFBA' }
};
export var BSTAT_ORDER = ['done', 'ok', 'late', 'over', 'none'];
export var OVSTAT = {
  blocked: { label: 'Blocked', text: '#A4461C', soft: '#FBEAE1', roof: '#D4774A', edge: '#B85E33' },
  over:    { label: 'Over budget', text: '#8F2F22', soft: '#F6E0DC', roof: '#B04A3A', edge: '#913A2C' },
  ahead:   { label: 'Spend ahead', text: '#7A5400', soft: '#FBF1DC', roof: '#D9A441', edge: '#B7861F' },
  late:    { label: 'Late', text: '#4F3F80', soft: '#EEEAF6', roof: '#8C7AB8', edge: '#6F5E9C' },
  ok:      { label: 'On track', text: '#285A99', soft: '#E4ECF6', roof: '#6F95C6', edge: '#5379AD' },
  done:    { label: 'Done', text: '#1E6B4E', soft: '#E3F1EB', roof: '#4E9A7C', edge: '#3A7F64' },
  none:    { label: 'Not started', text: '#4A5565', soft: '#EEF0F3', roof: '#C3C9D1', edge: '#A7AFBA' }
};
export var OVSTAT_ORDER = ['blocked', 'over', 'ahead', 'late', 'ok', 'done', 'none'];
export var BUILD_STAGE = /^(co|de|op)$|construct|deploy|operat/i;
export var PO_STAGE = /^po$|purchas/i;
export var BUD_STAGE = /^bu$|budget/i;
