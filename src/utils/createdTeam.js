let created = null;

export const setCreatedTeam = (team) => { created = team; };
export const takeCreatedTeam = () => { const t = created; created = null; return t; };
