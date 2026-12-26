/**
 * tradingview alerts — read-only access to pricealerts.tradingview.com.
 *
 * One command, multiple modes via --type:
 *   list      → GET  /list_alerts        all alerts (active + paused)
 *   active    → GET  /list_alerts        filtered to armed alerts
 *   triggered → POST /list_fires         alerts that fired
 *   log       → POST /list_fires         same feed as triggered
 *   offline   → POST /get_offline_fires  fired while user was offline
 *
 * The older /get_active_alerts, /get_triggered_alerts and /get_log paths no
 * longer exist, and the API reports every failure as HTTP 200 with s:"error",
 * so unwrapAlerts() must run before normalizing or a failure reads as "none".
 *
 * Auth: cookies harvested via CDP. READ-ONLY: write endpoints (create_alert,
 * edit_alert, remove_alert, restart_alert) are intentionally NOT exposed.
 */

import { cli, Strategy } from '@jackwener/opencli/registry';
import { tradingViewFetch } from './lib/cookies.js';
import { normalizeAlerts, unwrapAlerts } from './lib/alerts.js';

const ALERTS_BASE = 'https://pricealerts.tradingview.com';

const ENDPOINTS = {
  list: { path: '/list_alerts' },
  active: { path: '/list_alerts' },
  triggered: { path: '/list_fires', post: true },
  offline: { path: '/get_offline_fires', post: true },
  log: { path: '/list_fires', post: true },
};

cli({
  site: 'tradingview',
  name: 'alerts',
  description: 'TradingView price alerts (read-only): list, active, triggered, offline-fires, log',
  access: 'read',
  strategy: Strategy.PUBLIC,
  browser: false,
  args: [
    {
      name: 'type',
      default: 'list',
      choices: ['list', 'active', 'triggered', 'offline', 'log'],
      help: 'Which alert view to fetch (default: list)',
    },
  ],
  columns: ['id', 'name', 'symbol', 'type', 'condition', 'value', 'active', 'status', 'fired_at'],
  func: async (args) => {
    const which = String(args.type || 'list').toLowerCase();
    const endpoint = ENDPOINTS[which];
    if (!endpoint) throw new Error(`Unknown alerts --type: ${which}. One of: ${Object.keys(ENDPOINTS).join(', ')}`);

    const init = endpoint.post
      ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: '{"payload":{}}' }
      : {};
    const res = await tradingViewFetch(`${ALERTS_BASE}${endpoint.path}`, init);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`alerts ${res.status}: ${text.slice(0, 200)}`);
    }
    const rows = normalizeAlerts(unwrapAlerts(await res.json(), endpoint.path));
    return which === 'active' ? rows.filter((r) => r.active !== false) : rows;
  },
});
