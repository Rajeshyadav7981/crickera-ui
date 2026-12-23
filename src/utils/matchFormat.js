export const isLiveStatus = (s) => s === 'live' || s === 'in_progress' || s === 'ongoing';

export const statusKind = (s) => {
  if (isLiveStatus(s)) return 'live';
  if (s === 'completed') return 'completed';
  if (s === 'draft' || s === 'created') return 'draft';
  return 'upcoming';
};

const dateOf = (d) => {
  const v = d ? new Date(d) : null;
  return v && !Number.isNaN(v.getTime()) ? v : null;
};

export const fmtDay = (d) => dateOf(d)?.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) || null;

export const fmtRelativeDay = (d) => {
  const v = dateOf(d);
  if (!v) return null;
  const now = new Date();
  const days = Math.round((new Date(v.getFullYear(), v.getMonth(), v.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return fmtDay(d);
};

export const fmtDateRange = (start, end) => {
  const s = fmtDay(start), e = fmtDay(end);
  return s && e && s !== e ? `${s} – ${e}` : s || e;
};

export const fmtOvers = (v) => (v == null || Number.isNaN(Number(v)) ? null : Number(v).toFixed(1));

export const fmtMoney = (n) => {
  const v = Number(n);
  if (!v) return null;
  if (v >= 100000) return `₹${(v / 100000).toFixed(v % 100000 === 0 ? 0 : 1)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return `₹${v}`;
};

export const fmtKm = (n) => {
  const v = Number(n);
  return n == null || Number.isNaN(v) ? null : `${v < 10 ? v.toFixed(1) : Math.round(v)} km`;
};

export const initials = (name) => (name || '?').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();

export const formatLabel = (m) => {
  const explicit = (m.match_format || m.match_type_format || '').toUpperCase();
  if (['T5', 'T10', 'T15', 'T20', 'ODI', 'TEST'].includes(explicit)) return explicit;
  const o = Number(m.overs);
  if (!o) return null;
  return o <= 20 ? `T${o}` : o === 50 ? 'ODI' : `${o} ov`;
};

const STAGES = {
  final: 'Final', semi_final: 'Semi Final', quarter_final: 'Quarter Final', round_of_16: 'Round of 16',
  preliminary_round: 'Preliminary', league_matches: 'League', super_league: 'Super League',
};

export const stageLabel = (m) => {
  if (m.stage_label) return m.stage_label;
  const n = (m.stage_name || '').toLowerCase();
  return n ? STAGES[n] || n.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : null;
};

export const matchTitle = (m) => [m.name || stageLabel(m), m.match_number ? `Match ${m.match_number}` : null].filter(Boolean).join(' · ');

export const calcCRR = (runs, overs) => {
  const n = Number(overs);
  if (runs == null || !n) return null;
  const balls = Math.floor(n) * 6 + Math.round((n - Math.floor(n)) * 10);
  return balls > 0 ? (Number(runs) / (balls / 6)).toFixed(2) : null;
};

export const liveLine = (m) => {
  const a = m.team_a_runs, b = m.team_b_runs;
  if (a != null && b != null && a !== b && m.team_a_overs != null && m.team_b_overs != null) {
    const chaser = a < b ? m.team_a_name : m.team_b_name;
    if (chaser) return `${chaser} need ${Math.abs(a - b) + 1} to win`;
  }
  const battingA = m.batting_team_id ? m.batting_team_id === m.team_a_id : a != null;
  const crr = calcCRR(battingA ? a : b, battingA ? m.team_a_overs : m.team_b_overs);
  return crr ? `CRR ${crr}` : 'Match in progress';
};

export const resultLine = (m) => {
  if (m.result_summary) return m.result_summary;
  if (m.status !== 'completed' || !m.winner_id) return null;
  const aWon = m.winner_id === m.team_a_id;
  const name = aWon ? m.team_a_name : m.winner_id === m.team_b_id ? m.team_b_name : null;
  if (!name) return 'Match completed';
  const a = m.team_a_runs, b = m.team_b_runs;
  if (a != null && b != null) {
    if (aWon && a > b) return `${name} won by ${a - b} runs`;
    if (!aWon && b > a) {
      const left = 10 - (m.team_b_wickets ?? 0);
      return `${name} won by ${left} wicket${left === 1 ? '' : 's'}`;
    }
  }
  return `${name} won`;
};

export const fmtRate = (value, digits = 1) => {
  const n = Number(value);
  return value == null || value === '' || !Number.isFinite(n) ? '-' : n.toFixed(digits);
};
