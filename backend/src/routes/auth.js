import { recordAuthentication } from '../services/acquisitionAnalytics.js';
import { Router } from 'express';
import {
  authenticateUser,
  buildSessionCookie,
  changeUserPassword,
  clearSessionCookie,
  convertGuestToAccount,
  createSession,
  getUserBySessionToken,
  registerGuestUser,
  registerUser,
  revokeSession,
  updatePlayerProfileLanguage,
  updateUserEmail,
} from '../services/authService.js';
import {
  authenticateWithGoogle,
  getGoogleAuthPublicConfig,
} from '../services/googleAuthService.js';
import { deleteUserAccount } from '../services/accountDeletionService.js';
import { findPlayerProfileByUserId } from '../models/playerProfile.js';
import { getSessionToken } from '../middleware/auth.js';
import {
  changePasswordSchema,
  convertGuestSchema,
  deleteAccountSchema,
  googleLoginSchema,
  guestRegisterSchema,
  loginSchema,
  registerSchema,
  updateEmailSchema,
  updateLanguageSchema,
} from '../validators/auth.js';

const router = Router();

function serializeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    isGuest: Boolean(user.is_guest),
    isAdmin: Boolean(user.is_admin) && !user.is_guest,
    guestExpiresAt: user.guest_expires_at || null,
    email: user.email || null,
    hasPassword: Boolean(user.has_password),
  };
}

function serializePlayerProfile(profile) {
  return profile
    ? {
        displayName: profile.display_name,
        language: profile.language,
      }
    : null;
}

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const { user } = await registerUser(parsed);
    const { token, expiresAt } = await createSession(user.id);

    res.setHeader('Set-Cookie', buildSessionCookie(token, expiresAt));
    const profile = await findPlayerProfileByUserId(user.id);
    recordAuthentication(req, user, 'permanent_created');
    res.status(201).json({
      user: serializeUser(user),
      profile: serializePlayerProfile(profile),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/guest', async (req, res, next) => {
  try {
    const parsed = guestRegisterSchema.parse(req.body);
    const sessionToken = getSessionToken(req);
    const existingUser = sessionToken ? await getUserBySessionToken(sessionToken) : null;
    if (existingUser) {
      const profile = await findPlayerProfileByUserId(existingUser.id);
      recordAuthentication(req, existingUser, 'session_resumed');
      return res.json({
        user: serializeUser(existingUser),
        profile: serializePlayerProfile(profile),
        guestExpiresAt: existingUser.guest_expires_at || null,
      });
    }
    const { user, guestExpiresAt } = await registerGuestUser(parsed);
    const { token, expiresAt } = await createSession(user.id);

    res.setHeader('Set-Cookie', buildSessionCookie(token, expiresAt));
    const profile = await findPlayerProfileByUserId(user.id);
    recordAuthentication(req, user, 'guest_created');
    res.status(201).json({
      user: serializeUser(user),
      profile: serializePlayerProfile(profile),
      guestExpiresAt,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/convert', async (req, res, next) => {
  try {
    const token = getSessionToken(req);
    const current = token ? await getUserBySessionToken(token) : null;
    if (!current?.is_guest) {
      return res.status(400).json({ error: 'Compte invité requis pour la conversion.' });
    }

    const parsed = convertGuestSchema.parse(req.body);
    const email = parsed.email.trim().toLowerCase();
    const user = await convertGuestToAccount(current.id, { ...parsed, email });
    const profile = await findPlayerProfileByUserId(user.id);

    recordAuthentication(req, user, 'guest_converted');
    res.json({
      user: serializeUser(user),
      profile: serializePlayerProfile(profile),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await authenticateUser(parsed.username, parsed.password);
    const { token, expiresAt } = await createSession(user.id);

    res.setHeader('Set-Cookie', buildSessionCookie(token, expiresAt));
    const profile = await findPlayerProfileByUserId(user.id);
    recordAuthentication(req, user, 'session_resumed');
    res.json({
      user: serializeUser(user),
      profile: serializePlayerProfile(profile),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/providers', (_req, res) => {
  res.json({
    google: getGoogleAuthPublicConfig(),
  });
});

router.post('/google', async (req, res, next) => {
  try {
    const parsed = googleLoginSchema.parse(req.body);
    const token = getSessionToken(req);
    const currentUser = token ? await getUserBySessionToken(token) : null;

    let outcome;
    const user = await authenticateWithGoogle(parsed, {
      currentUser,
      onOutcome: value => { outcome = value; },
    });
    const { token: sessionToken, expiresAt } = await createSession(user.id);

    res.setHeader('Set-Cookie', buildSessionCookie(sessionToken, expiresAt));
    const profile = await findPlayerProfileByUserId(user.id);
    recordAuthentication(req, user, outcome);
    res.json({
      user: serializeUser(user),
      profile: serializePlayerProfile(profile),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const token = getSessionToken(req);
    await revokeSession(token);
    res.setHeader('Set-Cookie', clearSessionCookie());
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

async function requireSessionUser(req, res) {
  const token = getSessionToken(req);
  const user = token ? await getUserBySessionToken(token) : null;
  if (!user) {
    res.status(401).json({ error: 'Non authentifié.' });
    return null;
  }
  return user;
}

router.patch('/profile/password', async (req, res, next) => {
  try {
    const user = await requireSessionUser(req, res);
    if (!user) return;

    const parsed = changePasswordSchema.parse(req.body);
    await changeUserPassword(user.id, parsed.currentPassword, parsed.newPassword);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.patch('/profile/email', async (req, res, next) => {
  try {
    const user = await requireSessionUser(req, res);
    if (!user) return;

    const parsed = updateEmailSchema.parse(req.body);
    const email = parsed.email?.trim() || null;
    const updated = await updateUserEmail(user.id, email);
    const profile = await findPlayerProfileByUserId(user.id);
    res.json({
      user: serializeUser(updated),
      profile: serializePlayerProfile(profile),
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/profile/language', async (req, res, next) => {
  try {
    const user = await requireSessionUser(req, res);
    if (!user) return;

    const parsed = updateLanguageSchema.parse(req.body);
    await updatePlayerProfileLanguage(user.id, parsed.language);
    const profile = await findPlayerProfileByUserId(user.id);
    res.json({
      user: serializeUser(user),
      profile: serializePlayerProfile(profile),
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/profile', async (req, res, next) => {
  try {
    const token = getSessionToken(req);
    const user = token ? await getUserBySessionToken(token) : null;
    if (!user) {
      return res.status(401).json({ error: 'Non authentifié.' });
    }

    const parsed = deleteAccountSchema.parse(req.body);
    await deleteUserAccount(user, { password: parsed.password });

    res.setHeader('Set-Cookie', clearSessionCookie());
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.get('/me', async (req, res, next) => {
  try {
    const token = getSessionToken(req);
    const user = token ? await getUserBySessionToken(token) : null;
    if (!user) {
      return res.status(401).json({ error: 'Non authentifié.' });
    }
    const profile = await findPlayerProfileByUserId(user.id);
    res.json({
      user: serializeUser(user),
      profile: serializePlayerProfile(profile),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
