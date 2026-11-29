import express from 'express';
import { z } from 'zod';
import {
  analyticsEnabled, analyticsPurgeEnabled, consentCookie, consentStatus, excludedAccount, excludedRequest,
  grantConsent, hasAccountConsent, locallyDeclined, readConsentToken, recordAnalyticsRequestError, recordPublic, revokeConsent,
} from '../services/acquisitionAnalytics.js';

const router = express.Router();
const topics = [
  ['jeu-de-cartes-ninja', 'rpg-ninja', 'jeu-de-cartes-roguelite', 'jeu-de-cartes-multijoueur'],
  ['ninja-card-game', 'ninja-rpg', 'roguelite-card-game', 'multiplayer-card-game'],
];
const pages = new Set(['/fr/', '/en/', '/fr/regles', '/en/rules']);
for (const [index, lang] of ['fr', 'en'].entries()) {
  for (const slug of topics[index]) pages.add(`/${lang}/${slug}`);
}

const engines = new Set(['google.com', 'google.fr', 'google.be', 'bing.com', 'duckduckgo.com']);
const label = z.string().regex(/^[a-z0-9_-]{1,48}$/);
const publicEvent = z.object({
  id: z.string().uuid(),
  type: z.enum(['public_page_view', 'guest_cta_click', 'register_cta_click', 'resume_cta_click']),
  page: z.string().refine(page => pages.has(page)),
  externalReferrer: z.literal(true).optional(),
  domain: z.string().max(64).regex(/^[a-z0-9.-]+$/).optional(),
  utm_source: label.optional(),
  utm_medium: label.optional(),
  utm_campaign: label.optional(),
}).strict();

function configuration() {
  return {
    campaigns: (process.env.ACQUISITION_ANALYTICS_CAMPAIGNS ?? '').split(',').filter(value =>
      /^[a-z0-9_-]{1,48}:[a-z0-9_-]{1,48}:[a-z0-9_-]{1,48}$/.test(value)),
    domains: [...engines, ...(process.env.ACQUISITION_ANALYTICS_DOMAINS ?? '').split(',')
      .filter(value => /^[a-z0-9.-]{1,64}$/.test(value))],
  };
}

function attribution(event) {
  const campaign = [event.utm_source, event.utm_medium, event.utm_campaign];
  const { campaigns, domains } = configuration();
  const approved = campaign.every(Boolean) && campaigns.includes(campaign.join(':'));
  const organic = engines.has(event.domain);
  const domain = organic || domains.includes(event.domain) ? event.domain : null;
  const source = approved ? 'campaign' : organic ? 'organic' :
    event.domain || event.externalReferrer ? 'referral' : 'direct_or_unknown';
  return [source, domain, ...(approved ? campaign : [null, null, null])];
}

function cookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' };
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  const site = req.headers['sec-fetch-site'];
  const origin = req.get('origin');
  const sameHost = origin && URL.canParse(origin) && new URL(origin).hostname === req.hostname;
  if (req.method === 'POST' && (!req.is('application/json') ||
    (site ? site !== 'same-origin' : origin && !sameHost))) {
    return res.sendStatus(403);
  }
  next();
});

router.get('/status', async (req, res) => {
  const enabled = analyticsEnabled() && !excludedRequest(req) && !excludedAccount(req.user);
  const token = readConsentToken(req);
  try {
    const granted = enabled && !locallyDeclined(req) && await consentStatus(token, req.user);
    const accountConsent = analyticsPurgeEnabled() && !granted && await hasAccountConsent(req.user?.id);
    res.json({
      enabled, granted, canWithdraw: Boolean(token || accountConsent),
      ...(enabled && configuration()),
    });
  } catch {
    recordAnalyticsRequestError();
    res.sendStatus(503);
  }
});

router.post('/consent', async (req, res) => {
  try {
    const choice = z.object({
      granted: z.boolean(),
      scope: z.string().regex(/^(browser|[1-9][0-9]{0,9})$/).optional(),
    }).strict().safeParse(req.body);
    if (!choice.success) return res.sendStatus(400);
    const token = readConsentToken(req);
    if (!choice.data.granted) {
      const scope = choice.data.scope;
      const confirmed = await revokeConsent(
        token, scope === 'browser' ? null : req.user?.id, scope && scope !== 'browser' ? Number(scope) : null,
      );
      if (!confirmed) return res.sendStatus(409);
      res.clearCookie(consentCookie, cookieOptions());
      return res.sendStatus(204);
    }
    if (!analyticsEnabled() || excludedRequest(req) || excludedAccount(req.user)) {
      return res.sendStatus(403);
    }
    const existing = await consentStatus(token, req.user);
    if (!existing) {
      const issued = await grantConsent(req.user, token);
      res.cookie(consentCookie, issued, { ...cookieOptions(), maxAge: 60 * 86400000 });
    }
    return res.sendStatus(204);
  } catch {
    recordAnalyticsRequestError();
    return res.sendStatus(503);
  }
});

router.post('/event', async (req, res) => {
  if (locallyDeclined(req) || !analyticsEnabled() || excludedRequest(req) || excludedAccount(req.user)) {
    return res.sendStatus(204);
  }
  const result = publicEvent.safeParse(req.body);
  if (!result.success) return res.sendStatus(400);
  try {
    await recordPublic(readConsentToken(req), req.user, result.data, attribution(result.data));
    return res.sendStatus(204);
  } catch {
    recordAnalyticsRequestError();
    return res.sendStatus(503);
  }
});

export default router;
