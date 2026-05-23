import readline from 'readline';
import path from 'path';
import os from 'os';

import { parseCliArgs, createContext, getDiskInfo, formatSize, CATEGORIES } from './utils.js';
import { loadCleaners } from './registry.js';

// ═══════════════════════════════════════════════════════════
// ANSI & VISUAL THEME
// ═══════════════════════════════════════════════════════════

const E = '\x1B[';
const CLEAR = `${E}2J${E}H`;
const HIDE  = `${E}?25l`;
const SHOW  = `${E}?25h`;
const R     = `${E}0m`;
const BOLD  = `${E}1m`;
const DIM   = `${E}2m`;

// Foreground colors
const fg = {
  r: `${E}31m`, g: `${E}32m`, y: `${E}33m`,
  c: `${E}36m`, w: `${E}37m`, gr: `${E}90m`,
  teal: `${E}38;5;43m`,
};
// Background colors
const bg = {
  cur:    `${E}48;5;237m`,   // cursor row
  curSel: `${E}48;5;23m`,    // cursor + selected
  warn:   `${E}41m`,         // red bg
};

const SPINNER = ['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏'];

// ═══════════════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════════════

const config = parseCliArgs();
const ctx    = createContext(config);

let state        = 'scanning';
let items        = [];
let displayList  = [];
let cursor       = 0;
let offset       = 0;
let diskInfo     = null;

let cleaners     = [];
let scanQueue    = [];
let scanDone     = 0;
let scanTotal    = 0;
let scanFoundKB  = 0;

let frame = 0;

let cleanProg    = { cur: 0, total: 0, name: '' };
let reclaimedKB  = 0;
let cleanResults = [];

// ═══════════════════════════════════════════════════════════
// TERMINAL
// ═══════════════════════════════════════════════════════════

readline.emitKeypressEvents(process.stdin);
if (process.stdin.isTTY) process.stdin.setRawMode(true);
process.stdout.write(HIDE);
process.on('exit', () => process.stdout.write(SHOW));

const MAX_W = 74;
const CW = () => Math.min(process.stdout.columns || 80, MAX_W);
const CH = () => process.stdout.rows || 30;

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════

function strip(s) { return s.replace(/\x1B\[[0-9;]*[a-zA-Z]/g, ''); }

function pad(s, w) {
  const vis = strip(s).length;
  return s + ' '.repeat(Math.max(0, w - vis));
}

function trunc(s, max) {
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

function line(ch = '━') { return `${fg.c}${ch.repeat(CW())}${R}`; }
function thinLine()      { return `${fg.gr}${'─'.repeat(CW())}${R}`; }

function gradBar(pct, width = 30) {
  const filled = Math.round((pct / 100) * width);
  const colors = [45, 44, 43, 42, 41, 46];
  let bar = '';
  for (let i = 0; i < width; i++) {
    if (i < filled) {
      const ci = Math.min(Math.floor((i / Math.max(filled, 1)) * colors.length), colors.length - 1);
      bar += `${E}38;5;${colors[ci]}m█`;
    } else {
      bar += `${E}38;5;239m░`;
    }
  }
  return bar + R;
}

// ═══════════════════════════════════════════════════════════
// BUILD DISPLAY LIST
// ═══════════════════════════════════════════════════════════

function rebuild() {
  const ord = Object.fromEntries(
    Object.entries(CATEGORIES).map(([k, v]) => [k, v.order])
  );
  items.sort((a, b) => {
    const co = (ord[a.category] || 99) - (ord[b.category] || 99);
    return co !== 0 ? co : b.sizeKB - a.sizeKB;
  });

  displayList = [];
  let last = null;
  for (const it of items) {
    if (it.category !== last) {
      const cat = CATEGORIES[it.category] || { icon: '❓', label: it.category };
      const group = items.filter(x => x.category === it.category);
      displayList.push({
        isHeader: true,
        label: `${cat.icon} ${cat.label}`,
        count: group.length,
        sizeStr: formatSize(group.reduce((s, x) => s + x.sizeKB, 0)),
      });
      last = it.category;
    }
    displayList.push({ ...it, isHeader: false });
  }
  cursor = displayList.findIndex(d => !d.isHeader);
  if (cursor < 0) cursor = 0;
  offset = 0;
}

// ═══════════════════════════════════════════════════════════
// RENDER DISPATCHER
// ═══════════════════════════════════════════════════════════

function render() {
  process.stdout.write(CLEAR);
  switch (state) {
    case 'scanning':  rScanning(); break;
    case 'dashboard': rDashboard(); break;
    case 'confirm':   rConfirm(); break;
    case 'cleaning':  rCleaning(); break;
    case 'done':      rDone(); break;
  }
}

// ───────────────────────────────────────────────────────────
// SCANNING
// ───────────────────────────────────────────────────────────

function rScanning() {
  const w = CW();
  const sp = SPINNER[frame];
  const pct = scanTotal > 0 ? Math.round((scanDone / scanTotal) * 100) : 0;
  const cur = scanQueue[0]?.name || 'Finishing...';

  console.log(line());
  console.log(`  🧹 ${BOLD}D E V   C L E A N E R${R}`);
  console.log(line());
  console.log('');

  // Stats row
  const s1 = `${BOLD}${fg.c}${scanDone}${R}${DIM}/${scanTotal} scanned${R}`;
  const s2 = `${BOLD}${fg.g}${formatSize(scanFoundKB)}${R} ${DIM}found${R}`;
  const s3 = diskInfo ? `${BOLD}${fg.y}${formatSize(diskInfo.availKB)}${R} ${DIM}free${R}` : '';
  console.log(`  ${s1}     ${s2}     ${s3}`);
  console.log('');

  // Progress bar
  console.log(`  ${gradBar(pct, Math.min(w - 12, 40))}  ${BOLD}${pct}%${R}`);
  console.log('');
  console.log(`  ${fg.y}${sp}${R}  ${cur}`);
  console.log('');

  const home = os.homedir();
  const paths = config.scanPaths.map(p => `~/${path.relative(home, p)}`).join(', ');
  console.log(thinLine());
  console.log(`  ${DIM}${paths}  ·  depth ${config.depth}  ·  min ${formatSize(config.minSizeKB)}${R}`);
  console.log(line());
}

// ───────────────────────────────────────────────────────────
// DASHBOARD
// ───────────────────────────────────────────────────────────

function rDashboard() {
  const w = CW();
  const selN  = items.filter(i => i.selected).length;
  const selKB = items.filter(i => i.selected).reduce((s, i) => s + i.sizeKB, 0);
  const totKB = items.reduce((s, i) => s + i.sizeKB, 0);

  // Header
  console.log(line());
  const left = `  🧹 ${BOLD}DEV CLEANER${R}`;
  const right = diskInfo ? `${DIM}💾 ${formatSize(diskInfo.availKB)} free${R}` : '';
  const gap = Math.max(2, w - strip(left).length - strip(right).length);
  console.log(left + ' '.repeat(gap) + right);

  // Stats
  let stats = `  ${DIM}${items.length} items · ${formatSize(totKB)} found${R}`;
  if (selN > 0) stats += `   ${fg.g}✓ ${selN} selected (${formatSize(selKB)})${R}`;
  console.log(stats);

  if (config.dryRun) console.log(`  ${bg.warn}${BOLD} DRY RUN ${R}`);
  console.log(line());

  // Hotkeys
  console.log(`  ${DIM}↑↓${R} Move  ${DIM}␣${R} Select  ${DIM}a${R} All  ${DIM}⏎${R} Clean  ${DIM}i${R} Info  ${DIM}q${R} Quit`);
  console.log(thinLine());

  if (items.length === 0) {
    console.log(`\n  ${fg.g}🎉 No junk found above ${formatSize(config.minSizeKB)}${R}`);
    console.log(`  ${DIM}Try --min-size 1 to lower threshold${R}\n`);
    console.log(line());
    return;
  }

  // Item list
  const maxRows = CH() - 13;
  const vis = displayList.slice(offset, offset + maxRows);

  for (let vi = 0; vi < vis.length; vi++) {
    const entry = vis[vi];
    const idx = offset + vi;

    if (entry.isHeader) {
      const hdr = `  ${fg.c}${entry.label}${R}  ${DIM}${entry.count} · ${entry.sizeStr}${R}`;
      const fill = Math.max(0, w - strip(hdr).length - 2);
      console.log(`\n${hdr}  ${fg.gr}${'─'.repeat(fill)}${R}`);
      continue;
    }

    renderItem(entry, idx === cursor, w);
  }

  // Scroll indicator
  if (displayList.length > maxRows) {
    const pct = Math.round((cursor / Math.max(1, displayList.length - 1)) * 100);
    console.log(`\n  ${DIM}${pct}% ·${R} ${fg.gr}${'─'.repeat(6)}${R}${fg.c}●${R}${fg.gr}${'─'.repeat(6)}${R}`);
  }

  // Info bar
  const cur = displayList[cursor];
  if (cur && !cur.isHeader) {
    console.log(thinLine());
    const riskLabel = cur.risk === 'safe' ? `${fg.g}SAFE${R}` : cur.risk === 'moderate' ? `${fg.y}MODERATE${R}` : `${fg.r}RISKY${R}`;
    console.log(`  ${riskLabel}  ${fg.gr}│${R}  ${cur.description}`);
    console.log(`  ${fg.teal}💡 ${cur.suggestion}${R}`);
  }
  console.log(line());
}

function renderItem(entry, isCur, w) {
  const name = trunc(entry.name, 38);
  const size = formatSize(entry.sizeKB);

  // Fixed layout: prefix(4) + check(1) + sp + risk(1) + sp + name(38) + dots + sp + size(~10)
  const nameLen = name.length;
  const dotsLen = Math.max(2, w - 4 - 1 - 1 - 1 - 1 - nameLen - 2 - size.length - 2);
  const dots = '·'.repeat(dotsLen);

  if (isCur) {
    // Full-width highlighted row. BG set first, only FG changes, R only at very end.
    const b = entry.selected ? bg.curSel : bg.cur;
    const riskCol = entry.risk === 'safe' ? fg.g : entry.risk === 'moderate' ? fg.y : fg.r;
    const chk = entry.selected ? `${fg.g}◉` : `${fg.gr}○`;

    // Build: BG → riskEdge → check → risk dot → bold name → dots → bold size → pad → R
    let s = `${b}${riskCol} ▍ ${chk}${b} ${riskCol}●${b} `;
    s += `${BOLD}${fg.w}${name}`;
    s += `${E}22m${fg.gr} ${dots}  `;  // unbold + gray dots (22m = not bold)
    s += `${BOLD}${fg.w}${size}`;
    console.log(pad(s, w + 80) + R);  // +80 to account for ANSI escapes in pad calculation
    // Actually let's do this properly:
  } else {
    const riskCol = entry.risk === 'safe' ? fg.g : entry.risk === 'moderate' ? fg.y : fg.r;
    const chk = entry.selected ? `${fg.g}◉${R}` : `${fg.gr}○${R}`;
    console.log(`    ${chk} ${riskCol}●${R} ${name} ${DIM}${dots}${R}  ${BOLD}${size}${R}`);
  }
}

// Overwrite renderItem to fix the cursor highlight properly
// The issue: pad() can't calculate visible width when there are many ANSI codes
// Solution: manually compute visible length and pad

{
  const _orig = renderItem;
  renderItem = function(entry, isCur, w) {
    const name = trunc(entry.name, 38);
    const size = formatSize(entry.sizeKB);

    // Visible layout:  " ▍ ○ ● name ···· size "
    //                   1+1+1+1+1+1+name+1+dots+2+size+1
    const visPrefix = isCur ? 6 : 4;  // " ▍ ○ ● " vs "    ○ ● "
    const visSuffix = 2 + size.length + 1; // "  size "
    const dotsLen = Math.max(2, w - visPrefix - name.length - visSuffix - 1);
    const dots = '·'.repeat(dotsLen);

    const riskCol = entry.risk === 'safe' ? fg.g : entry.risk === 'moderate' ? fg.y : fg.r;

    if (isCur) {
      const b = entry.selected ? bg.curSel : bg.cur;
      const chk = entry.selected ? `${fg.g}◉` : `${fg.gr}○`;

      // Compose the full-width line. Never use R inside — only FG changes.
      // At points where we'd normally R, we just set fg.gr (dim via color).
      const visLen = 1 + 1 + 1 + 1 + 1 + 1 + name.length + 1 + dotsLen + 2 + size.length;
      const trailing = Math.max(0, w - visLen);

      let s = b;                         // set background
      s += `${riskCol} ▍`;               // risk-colored left edge
      s += ` ${chk}`;                    // check (fg changes, bg persists)
      s += `${b} ${riskCol}●`;           // risk dot
      s += `${b} ${BOLD}${fg.w}${name}`; // bold white name
      s += `${E}22m${fg.gr} ${dots}`;    // unbold (22m), gray dots
      s += `  ${BOLD}${fg.w}${size}`;    // bold white size
      s += ' '.repeat(trailing);         // fill to width
      s += R;                            // reset at end
      console.log(s);
    } else {
      const chk = entry.selected ? `${fg.g}◉${R}` : `${fg.gr}○${R}`;
      console.log(`    ${chk} ${riskCol}●${R} ${name} ${fg.gr}${dots}${R}  ${BOLD}${size}${R}`);
    }
  };
}

// ───────────────────────────────────────────────────────────
// CONFIRMATION
// ───────────────────────────────────────────────────────────

function rConfirm() {
  const sel = items.filter(i => i.selected);
  const totalKB = sel.reduce((s, i) => s + i.sizeKB, 0);

  console.log(line());
  console.log(`  🧹 ${BOLD}DEV CLEANER${R}  ·  ${fg.y}${BOLD}Confirm${R}`);
  console.log(line());
  console.log('');

  if (config.dryRun) console.log(`  ${bg.warn}${BOLD} DRY RUN ${R}  ${DIM}Nothing will be deleted${R}\n`);

  console.log(`  Clean ${BOLD}${sel.length} items${R}, reclaim ${BOLD}${fg.g}${formatSize(totalKB)}${R}\n`);

  if (sel.some(i => i.risk === 'risky')) {
    console.log(`  ${fg.r}${BOLD}⚠  RISKY items included — cannot be easily restored!${R}\n`);
  }

  for (const risk of ['risky', 'moderate', 'safe']) {
    const grp = sel.filter(i => i.risk === risk);
    if (!grp.length) continue;
    const rCol = risk === 'safe' ? fg.g : risk === 'moderate' ? fg.y : fg.r;
    const rLabel = risk.toUpperCase();
    console.log(`  ${rCol}${rLabel}${R}  ${DIM}(${grp.length} · ${formatSize(grp.reduce((s,i)=>s+i.sizeKB,0))})${R}`);
    grp.slice(0, 4).forEach(i => console.log(`    ${rCol}●${R} ${i.name}  ${DIM}${formatSize(i.sizeKB)}${R}`));
    if (grp.length > 4) console.log(`    ${DIM}+${grp.length - 4} more${R}`);
    console.log('');
  }

  console.log(thinLine());
  console.log(`  ${fg.g}${BOLD}y${R} Proceed    ${fg.r}${BOLD}n${R}/${BOLD}Esc${R} Cancel`);
  console.log(line());
}

// ───────────────────────────────────────────────────────────
// CLEANING
// ───────────────────────────────────────────────────────────

function rCleaning() {
  const pct = cleanProg.total > 0
    ? Math.round((cleanProg.cur / cleanProg.total) * 100) : 0;

  console.log(line());
  console.log(`  🧹 ${BOLD}DEV CLEANER${R}  ·  ${fg.y}${BOLD}Cleaning...${R}`);
  console.log(line());
  console.log('');
  console.log(`  ${gradBar(pct, 36)}  ${BOLD}${pct}%${R}`);
  console.log(`  ${DIM}${cleanProg.cur}/${cleanProg.total}${R}  ${trunc(cleanProg.name, 50)}`);
  console.log('');
  if (config.dryRun) console.log(`  ${bg.warn}${BOLD} DRY RUN ${R}`);
  console.log(line());
}

// ───────────────────────────────────────────────────────────
// DONE
// ───────────────────────────────────────────────────────────

function rDone() {
  console.log(line());
  console.log(`  🧹 ${BOLD}DEV CLEANER${R}  ·  ${fg.g}${BOLD}Done ✓${R}`);
  console.log(line());
  console.log('');
  console.log(`  Reclaimed  ${BOLD}${fg.g}${formatSize(reclaimedKB)}${R}`);
  console.log(`  Items      ${BOLD}${cleanResults.length}${R}`);
  console.log('');

  const failed = cleanResults.filter(r => !r.success);
  if (failed.length) {
    console.log(`  ${fg.y}⚠ ${failed.length} issue(s):${R}`);
    failed.forEach(r => console.log(`    ${fg.r}✗${R} ${r.name}: ${DIM}${r.message}${R}`));
  } else {
    console.log(`  ${fg.g}✓${R} All items cleaned successfully.`);
  }
  console.log('');
  console.log(thinLine());
  console.log(`  ${DIM}Press any key to exit${R}`);
  console.log(line());
}

// ───────────────────────────────────────────────────────────
// INFO PANEL
// ───────────────────────────────────────────────────────────

function showInfo(item) {
  state = 'info';
  process.stdout.write(CLEAR);

  const cat = CATEGORIES[item.category] || { icon: '❓', label: item.category };
  const riskLabel = item.risk === 'safe' ? `${fg.g}SAFE${R}` : item.risk === 'moderate' ? `${fg.y}MODERATE${R}` : `${fg.r}RISKY${R}`;

  console.log(line());
  console.log(`  🧹 ${BOLD}DEV CLEANER${R}  ·  ${fg.c}${BOLD}Details${R}`);
  console.log(line());
  console.log('');

  const L = (lbl) => `  ${fg.gr}${lbl.padEnd(13)}${R}`;
  console.log(`${L('Name')}${BOLD}${item.name}${R}`);
  console.log(`${L('Path')}${DIM}${item.path}${R}`);
  console.log(`${L('Size')}${BOLD}${fg.g}${formatSize(item.sizeKB)}${R}`);
  console.log(`${L('Category')}${cat.icon} ${cat.label}`);
  console.log(`${L('Risk')}${riskLabel}`);
  console.log('');
  console.log(thinLine());
  console.log(`${L('Description')}${item.description}`);
  console.log(`${L('Suggestion')}${fg.teal}${item.suggestion}${R}`);
  console.log(`${L('Command')}${item.cleanCmd ? `${fg.c}${item.cleanCmd}${R}` : `${DIM}rm -rf "${item.path}"${R}`}`);
  console.log('');
  console.log(line());
  console.log(`  ${DIM}Press any key to go back${R}`);
}

// ═══════════════════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════════════════

function moveCursor(dir) {
  let next = cursor + dir;
  while (next >= 0 && next < displayList.length && displayList[next].isHeader) next += dir;
  if (next >= 0 && next < displayList.length) {
    cursor = next;
    ensureVisible();
    render();
  }
}

function ensureVisible() {
  const max = CH() - 13;
  if (cursor < offset) {
    offset = cursor;
    if (offset > 0 && displayList[offset - 1]?.isHeader) offset--;
  }
  if (cursor >= offset + max) {
    offset = cursor - max + 1;
    if (offset < 0) offset = 0;
  }
}

function curItem() {
  const e = displayList[cursor];
  return (e && !e.isHeader) ? e : null;
}

// ═══════════════════════════════════════════════════════════
// KEYBOARD
// ═══════════════════════════════════════════════════════════

process.stdin.on('keypress', (str, key) => {
  if (!key) return;
  if (key.ctrl && key.name === 'c') process.exit();
  if (state === 'scanning') return;

  if (state === 'dashboard') {
    switch (key.name) {
      case 'up':    moveCursor(-1); break;
      case 'down':  moveCursor(1); break;
      case 'space': {
        const it = curItem();
        if (it) {
          it.selected = !it.selected;
          const src = items.find(i => i.id === it.id);
          if (src) src.selected = it.selected;
          render();
        }
        break;
      }
      case 'return':
        if (items.some(i => i.selected)) { state = 'confirm'; render(); }
        break;
      case 'escape': process.exit(); break;
      default:
        if (str === 'q') process.exit();
        if (str === 'a') {
          const allSel = items.every(i => i.selected);
          items.forEach(i => i.selected = !allSel);
          displayList.forEach(d => { if (!d.isHeader) d.selected = !allSel; });
          render();
        }
        if (str === 'i') { const it = curItem(); if (it) showInfo(it); }
    }
  } else if (state === 'confirm') {
    if (str === 'y') runClean();
    else if (str === 'n' || key.name === 'escape') { state = 'dashboard'; render(); }
  } else if (state === 'info') {
    state = 'dashboard'; render();
  } else if (state === 'done') {
    process.exit();
  }
});

// ═══════════════════════════════════════════════════════════
// SCAN
// ═══════════════════════════════════════════════════════════

async function startScan() {
  diskInfo = await getDiskInfo();
  cleaners = await loadCleaners();
  scanQueue = [...cleaners];
  scanTotal = cleaners.length;
  scanDone = 0;
  render();

  const tick = setInterval(() => {
    frame = (frame + 1) % SPINNER.length;
    if (state === 'scanning') render();
  }, 80);

  for (const cl of cleaners) {
    const found = await cl.scan(ctx);
    for (const it of found) it._cleanerRef = cl;
    items.push(...found);
    scanFoundKB = items.reduce((s, i) => s + i.sizeKB, 0);
    scanQueue.shift();
    scanDone++;
  }

  clearInterval(tick);
  rebuild();
  state = 'dashboard';
  render();
}

// ═══════════════════════════════════════════════════════════
// CLEAN
// ═══════════════════════════════════════════════════════════

async function runClean() {
  const sel = items.filter(i => i.selected);
  state = 'cleaning';
  cleanProg = { cur: 0, total: sel.length, name: '' };
  reclaimedKB = 0;
  cleanResults = [];

  for (const it of sel) {
    cleanProg.name = it.name;
    render();
    const res = await it._cleanerRef.clean(it, ctx, config.dryRun);
    cleanResults.push({ ...res, name: it.name });
    reclaimedKB += it.sizeKB;
    cleanProg.cur++;
  }

  state = 'done';
  render();
}

// ═══════════════════════════════════════════════════════════
startScan();
