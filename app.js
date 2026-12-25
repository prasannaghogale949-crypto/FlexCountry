// Project Settings > API. The anon key is public. NEVER put the service_role key here.
const SUPABASE_URL = 'https://owygvswhftofckpvugrv.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9-Nf_Akpr-XDaTdIF-wFzg_Jl1rCwz7';

console.log('app.js v2', SUPABASE_URL);
const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = (id) => document.getElementById(id);
let names = {};
let selected = null;

// Weeks start Sunday 12:00 UTC (same rule as the database)
function weekStart(now = Date.now()) {
  const s = new Date(now + 43200000);
  const sinceMonday = (s.getUTCDay() + 6) % 7;
  return Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate() - sinceMonday) - 43200000;
}

function row(left, right) {
  const a = document.createElement('span');
  const b = document.createElement('span');
  a.textContent = left;
  b.textContent = right;
  b.className = 'pts';
  return [a, b];
}

async function load() {
  const week = new Date(weekStart()).toISOString();
  const [countries, board] = await Promise.all([
    db.from('countries').select('*'),
    db.from('leaderboard').select('*').eq('week_start', week).order('position'),
  ]);
  if (countries.error || board.error) {
    $('status').textContent = 'Couldn’t load the board. Check the URL and key in app.js.';
    return;
  }
  names = Object.fromEntries(countries.data.map((c) => [c.code, c.name]));
  $('status').textContent = board.data.length ? '' : 'No points yet this week.';

  const [a, b] = board.data;
  const pa = a ? Number(a.points) : 0;
  const pb = b ? Number(b.points) : 0;
  const share = pa + pb ? (pa / (pa + pb)) * 100 : 50;
  $('nameA').textContent = a ? names[a.country_code] : '';
  $('nameB').textContent = b ? names[b.country_code] : '';
  $('pullA').style.width = share + '%';
  $('knot').style.left = share + '%';
  $('gap').textContent = b ? `${names[b.country_code]} is ${pa - pb} points behind.` : '';

  $('board').replaceChildren(...board.data.map((c) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.append(...row(`${c.position}. ${names[c.country_code]}`, `${c.points} points`));
    btn.onclick = () => { selected = c.country_code; loadRoster(); };
    li.append(btn);
    return li;
  }));
  if (selected) loadRoster();
}

async function loadRoster() {
  const code = selected;
  const { data, error } = await db.from('contributors').select('*')
    .eq('week_start', new Date(weekStart()).toISOString())
    .eq('country_code', code).order('position');
  if (error || code !== selected) return;
  $('rosterBox').hidden = !data.length;
  $('rosterTitle').textContent = `${names[code]} patriots`;
  $('roster').replaceChildren(...data.map((p) => {
    const li = document.createElement('li');
    const crown = p.position === 1 ? ' 👑 Top Patriot' : '';
    li.append(...row(p.handle + crown, `$${p.total}`));
    return li;
  }));
}

function tick() {
  const left = Math.max(0, weekStart() + 7 * 86400000 - Date.now());
  const d = Math.floor(left / 86400000);
  const h = Math.floor(left / 3600000) % 24;
  const m = Math.floor(left / 60000) % 60;
  const s = Math.floor(left / 1000) % 60;
  $('clock').textContent = `Board resets in ${d}d ${h}h ${m}m ${s}s`;
}

tick();
load();
setInterval(tick, 1000);
setInterval(load, 10000);
