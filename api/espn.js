// Vercel serverless function — proxies ESPN API calls server-side
// so CORS never blocks the browser. Runs at /api/espn?sport=nba&type=scoreboard

export default async function handler(req, res) {
    // Allow requests from any origin (our own frontend)
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
  
    const { sport, league, type = 'scoreboard' } = req.query;
  
    if (!sport || !league) {
      return res.status(400).json({ error: 'Missing sport or league param' });
    }
  
    const validSports = {
      basketball: ['nba', 'wnba'],
      football: ['nfl', 'college-football'],
      baseball: ['mlb'],
      hockey: ['nhl'],
    };
  
    if (!validSports[sport] || !validSports[sport].includes(league)) {
      return res.status(400).json({ error: 'Invalid sport/league combination' });
    }
  
    const validTypes = ['scoreboard', 'injuries'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid type param' });
    }
  
    try {
      const today = new Date();
      const dateStr = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;
  
      let url = `https://site.api.espn.com/apis/site/v2/sports/${sport}/${league}/${type}`;
      if (type === 'scoreboard') {
        url += `?dates=${dateStr}&limit=25`;
      } else if (type === 'injuries') {
        url += `?limit=200`;
      }
  
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; BetMindBot/1.0)',
          'Accept': 'application/json',
        },
      });
  
      if (!response.ok) {
        return res.status(response.status).json({
          error: `ESPN returned ${response.status} for ${sport}/${league}/${type}`,
        });
      }
  
      const data = await response.json();
  
      // Cache for 60 seconds on Vercel's edge
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30');
      return res.status(200).json(data);
  
    } catch (err) {
      console.error('ESPN proxy error:', err);
      return res.status(500).json({ error: err.message ?? 'Unknown error' });
    }
  }

  