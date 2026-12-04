// Vercel serverless function: /api/standings?lg=en|es|it|de|fr
// Key nằm trong biến môi trường FOOTBALL_API_KEY, KHÔNG viết thẳng vào code.
// FOOTBALL_PROVIDER = fd (football-data.org, mặc định) hoặc apisports (API-Football)
const FD = { en: 'PL', es: 'PD', it: 'SA', de: 'BL1', fr: 'FL1' };
const AS = { en: 39, es: 140, it: 135, de: 78, fr: 61 };

module.exports = async (req, res) => {
  const lg = req.query.lg;
  const key = process.env.FOOTBALL_API_KEY;
  const prov = process.env.FOOTBALL_PROVIDER || 'fd';
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate');
  if (!key) return res.status(500).json({ error: 'missing key' });
  try {
    if (prov === 'fd') {
      const code = FD[lg];
      if (!code) return res.status(400).json({ error: 'league' });
      const r = await fetch(`https://api.football-data.org/v4/competitions/${code}/standings`, { headers: { 'X-Auth-Token': key } });
      if (!r.ok) return res.status(r.status).json({ error: 'upstream' });
      const d = await r.json();
      const tb = (d.standings.find(s => s.type === 'TOTAL') || d.standings[0]).table;
      return res.json({ table: tb.map(t => ({ team: t.team.name, pts: t.points, played: t.playedGames })) });
    }
    const id = AS[lg];
    if (!id) return res.status(400).json({ error: 'league' });
    const now = new Date();
    const season = process.env.FOOTBALL_SEASON || (now.getMonth() < 6 ? now.getFullYear() - 1 : now.getFullYear());
    const r = await fetch(`https://v3.football.api-sports.io/standings?league=${id}&season=${season}`, { headers: { 'x-apisports-key': key } });
    if (!r.ok) return res.status(r.status).json({ error: 'upstream' });
    const d = await r.json();
    const tb = d.response[0].league.standings[0];
    return res.json({ table: tb.map(t => ({ team: t.team.name, pts: t.points, played: t.all.played })) });
  } catch (e) {
    return res.status(502).json({ error: 'fetch failed' });
  }
};
