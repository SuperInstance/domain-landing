/**
 * Domain Landing — deployable parking page for any domain.
 *
 * Deploy this Worker to a custom domain (e.g., superinstance.ai).
 * It renders a beautiful landing page that routes visitors to your live projects.
 *
 * Config is a JSON object mapping the hostname to its landing page config.
 * Set via DOMAIN_CONFIG env var (JSON string).
 *
 * Example DOMAIN_CONFIG:
 * {
 *   "superinstance.ai": {
 *     "title": "SuperInstance",
 *     "tagline": "4,000+ repos. One ecosystem.",
 *     "links": [
 *       { "label": "GitHub", "url": "https://github.com/SuperInstance" },
 *       { "label": "Search", "url": "https://search-superinstance.casey-digennaro.workers.dev" },
 *       { "label": "API", "url": "https://api-superinstance.casey-digennaro.workers.dev" }
 *     ]
 *   },
 *   "caseyfishing.com": {
 *     "title": "Casey Fishing",
 *     "tagline": "Edge AI for commercial fishing",
 *     "links": [
 *       { "label": "Ship Log", "url": "https://ship-log-search.casey-digennaro.workers.dev" },
 *       { "label": "Boat Status", "url": "https://emergency-alerts.casey-digennaro.workers.dev" }
 *     ]
 *   }
 * }
 *
 * Without config, renders a default SuperInstance landing page.
 */

const DEFAULT_CONFIG = {
  title: "SuperInstance",
  tagline: "4,000+ repos. One ecosystem.",
  links: [
    { label: "GitHub", url: "https://github.com/SuperInstance" },
    { label: "Search Repos", url: "https://search-superinstance.casey-digennaro.workers.dev" },
    { label: "Public API", url: "https://api-superinstance.casey-digennaro.workers.dev" },
    { label: "Status", url: "https://emergency-alerts.casey-digennaro.workers.dev" },
  ],
  social: {
    github: "https://github.com/SuperInstance",
  },
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const host = request.headers.get("host") || url.hostname;

    // Health check
    if (url.pathname === "/health") {
      return json({ ok: true, service: "domain-landing", host, version: "0.1.0" });
    }

    // Load config
    let configs = DEFAULT_CONFIG;
    if (env.DOMAIN_CONFIG) {
      try {
        const parsed = JSON.parse(env.DOMAIN_CONFIG);
        // If it has a host-mapped structure, use it
        if (parsed[host]) {
          configs = parsed[host];
        } else if (parsed.title) {
          configs = parsed;
        }
      } catch {}
    }

    // Admin endpoint to view current config
    if (url.pathname === "/config") {
      return json({ host, config: configs });
    }

    // Render landing page
    return new Response(renderLanding(configs, host), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  },
};

function renderLanding(config, host) {
  const links = (config.links || []).map(l =>
    `<a href="${esc(l.url)}" class="link-card"><span class="link-label">${esc(l.label)}</span><span class="link-arrow">→</span></a>`
  ).join("");

  const social = config.social || {};
  const socialHTML = [
    social.github ? `<a href="${esc(social.github)}" class="social">GitHub</a>` : "",
    social.twitter ? `<a href="${esc(social.twitter)}" class="social">Twitter</a>` : "",
    social.email ? `<a href="mailto:${esc(social.email)}" class="social">Email</a>` : "",
  ].filter(Boolean).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(config.title)} — ${esc(config.tagline || "")}</title>
  <meta name="description" content="${esc(config.tagline || config.title)}">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: #0a0a0f;
      color: #c0c0d0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
    }
    .container { max-width: 600px; text-align: center; }
    h1 {
      font-size: 3rem;
      font-weight: 800;
      background: linear-gradient(135deg, #79c0ff, #bc8cff);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 0.5rem;
      letter-spacing: -0.02em;
    }
    .tagline { color: #8b8b9b; font-size: 1.25rem; margin-bottom: 3rem; }
    .links { display: flex; flex-direction: column; gap: 0.75rem; margin-bottom: 2rem; }
    .link-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #13131a;
      border: 1px solid #2a2a35;
      border-radius: 12px;
      padding: 1rem 1.5rem;
      text-decoration: none;
      color: #e0e0f0;
      transition: all 0.2s;
    }
    .link-card:hover {
      border-color: #2563eb;
      background: #0d1117;
      transform: translateY(-1px);
    }
    .link-label { font-size: 1.1rem; }
    .link-arrow { color: #505060; transition: color 0.2s; }
    .link-card:hover .link-arrow { color: #2563eb; }
    .social { color: #505060; text-decoration: none; font-size: 0.875rem; margin: 0 0.5rem; }
    .social:hover { color: #e0e0f0; }
    .footer { margin-top: 3rem; color: #2a2a35; font-size: 0.75rem; }
    .footer a { color: #2a2a35; text-decoration: none; }
    .footer a:hover { color: #505060; }
  </style>
</head>
<body>
  <div class="container">
    <h1>${esc(config.title)}</h1>
    <p class="tagline">${esc(config.tagline || "")}</p>
    <div class="links">${links}</div>
    <div>${socialHTML}</div>
    <div class="footer"><a href="/health">health</a> · ${esc(host)}</div>
  </div>
</body>
</html>`;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
