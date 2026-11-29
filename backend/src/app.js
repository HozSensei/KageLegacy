import { analyticsRequestContext } from './services/acquisitionAnalytics.js';
import acquisitionAnalyticsRouter from './routes/acquisitionAnalytics.js';
import express from 'express';
import cors from 'cors';
import { formatZodError } from './utils/zodErrors.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';

import playerRouter from './routes/player.js';
import playersRouter from './routes/players.js';
import cardsRouter from './routes/cards.js';
import collectionRouter from './routes/collection.js';
import decksRouter from './routes/decks.js';
import talentsRouter from './routes/talents.js';
import combatRouter from './routes/combat.js';
import coopRouter from './routes/coop.js';
import asyncDuelRouter from './routes/asyncDuels.js';
import combatMissionsRouter from './routes/combatMissions.js';
import battlePassRouter from './routes/battlePass.js';
import achievementsRouter from './routes/achievements.js';
import onboardingRouter from './routes/onboarding.js';
import shopRouter from './routes/shop.js';
import inventoryRouter from './routes/inventory.js';
import stripeRouter from './routes/stripe.js';
import factionsRouter from './routes/factions.js';
import leaderboardRouter from './routes/leaderboard.js';
import communityRouter from './routes/community.js';
import adminRouter from './routes/admin.js';
import bugReportsRouter from './routes/bugReports.js';
import notificationsRouter from './routes/notifications.js';
import { attachUser } from './middleware/auth.js';

const app = express();

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  }),
);

// Stripe webhooks need the raw body for signature verification (before json parser).
app.use('/api/stripe', express.raw({ type: 'application/json' }), stripeRouter);

// Keep malformed analytics payloads out of the application's general error logger.
app.use(
  '/api/acquisition-analytics',
  express.json({ limit: '4kb' }),
  attachUser,
  acquisitionAnalyticsRouter,
  (error, _req, res, _next) => {
    const status = error.type === 'entity.parse.failed' ? 400 :
      error.type === 'entity.too.large' ? 413 : 503;
    res.sendStatus(status);
  },
);

app.use(express.json());
app.use(attachUser);
app.use(analyticsRequestContext);

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);

app.use('/api/player', playerRouter);
app.use('/api/players', playersRouter);
app.use('/api/cards', cardsRouter);
app.use('/api/collection', collectionRouter);
app.use('/api/decks', decksRouter);
app.use('/api/talents', talentsRouter);
app.use('/api/combat', combatRouter);
app.use('/api/coop', coopRouter);
app.use('/api/deck-duels', asyncDuelRouter);
app.use('/api/missions', combatMissionsRouter);
app.use('/api/battle-pass', battlePassRouter);
app.use('/api/achievements', achievementsRouter);
app.use('/api/onboarding', onboardingRouter);
app.use('/api/shop', shopRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/factions', factionsRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/community', communityRouter);
app.use('/api/admin', adminRouter);
app.use('/api/bug-reports', bugReportsRouter);
app.use('/api/notifications', notificationsRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.statusCode || (err.name === 'ZodError' ? 400 : 500);
  const message =
    err.name === 'ZodError' ? formatZodError(err) : err.message || 'Erreur interne du serveur';
  const payload = { error: message };
  if (err.code) payload.code = err.code;
  res.status(status).json(payload);
});

export default app;
