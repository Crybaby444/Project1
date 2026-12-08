import { randomBytes } from 'node:crypto';
import { ActivityService } from '../activity/activity.service';
import { Inject, Injectable } from '@nestjs/common';
import { DEFAULT_LOCALE, isLocale, type Locale, type LoginRequest, type RegisterRequest } from '@yoyo/shared';
import { CLOCK, type Clock } from '../clock/clock';
import { AppError } from '../common/app-error';
import { RateLimiter } from '../common/rate-limiter';
import { RATE_LIMITS } from '../common/rate-limits';
import { ENV, type Env } from '../config/env';
import type { EmailToken, EmailTokenType, User } from '../generated/prisma/client';
import { isUniqueViolation } from '../prisma/unique-violation';
import { MailService } from '../mail/mail.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { PrismaService } from '../prisma/prisma.service';
import { AccessTokenService } from './access-token.service';
import type { SessionTokens } from './cookies';
import type { GoogleIdentity } from './google-oauth.service';
import { PasswordService } from './password.service';
import { TwoFactorService } from './two-factor.service';
import { assertUsernameFree, generateUsername } from './identity';
import { hashToken, RefreshTokenService, type SessionMeta } from './refresh-token.service';

const HOUR = 3_600_000;
/** The email confirmation link works for 24 hours. */
const EMAIL_VERIFICATION_TTL_MS = 24 * HOUR;
/** The password reset link works for 1 hour. */
const PASSWORD_RESET_TTL_MS = HOUR;

const emailTaken = () => new AppError('AUTH_EMAIL_TAKEN', 409);
const invalidCredentials = () => new AppError('AUTH_INVALID_CREDENTIALS', 401);
const unauthenticated = () => new AppError('AUTH_UNAUTHENTICATED', 401);
const invalidLink = () =>
  new AppError('VALIDATION_FAILED', 400, 'This link is not valid', { token: 'This link is not valid' });

const GOOGLE = 'google' as const;

/** The site language of a path: `/lv/…` → lv, `/ru` → ru, anything else → en. */
export function localeFromPath(path: string): Locale {
  const first = path.split(/[/?#]/)[1] ?? '';
  return isLocale(first) ? first : DEFAULT_LOCALE;
}

/** `https://site` + `/lv` (no prefix for English) + path + `?token=…`, matching the site's URL scheme. */
function webLink(origin: string, locale: string, path: string, token: string): string {
  const prefix = isLocale(locale) && locale !== DEFAULT_LOCALE ? `/${locale}` : '';
  return `${origin}${prefix}${path}?token=${encodeURIComponent(token)}`;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly activity: ActivityService,
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly accessTokens: AccessTokenService,
    private readonly refreshTokens: RefreshTokenService,
    private readonly mail: MailService,
    private readonly limiter: RateLimiter,
    private readonly analytics: AnalyticsService,
    private readonly twoFactor: TwoFactorService,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: Pick<Env, 'WEB_ORIGIN'>,
  ) {}

  /** Creates the account, signs it in and emails the confirmation link (in the background). */
  async register(input: RegisterRequest, meta: SessionMeta): Promise<{ user: User; session: SessionTokens }> {
    if (await this.prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })) {
      throw emailTaken();
    }
    await assertUsernameFree(this.prisma, input.username);
    const passwordHash = await this.passwords.hash(input.password);
    let user: User;
    try {
      user = await this.prisma.user.create({
        data: {
          email: input.email,
          passwordHash,
          name: input.name,
          username: input.username,
          adultConfirmedAt: this.clock.now(),
          dataConsentAt: this.clock.now(),
          locale: input.locale ?? DEFAULT_LOCALE,
          createdAt: this.clock.now(),
        },
      });
    } catch (error) {
      // Two registrations raced past the checks above: the unique index decides which.
      if (isUniqueViolation(error)) {
        if (
          (await this.prisma.user.findUnique({
            where: { username: input.username },
            select: { id: true },
          })) !== null
        )
          await assertUsernameFree(this.prisma, input.username);
        throw emailTaken();
      }
      throw error;
    }
    const session = await this.startSession(user, meta);
    this.activity.record(
      'USER_REGISTERED',
      user.id,
      { type: 'USER', id: user.id },
      user.username ? `@${user.username}` : user.name,
    );
    await this.sendVerification(user);
    await this.analytics.count('FUNNEL', 'SIGNUP');
    return { user, session };
  }

  /** Marks the email confirmed. The link works once: every confirmation link of the user is used up. */
  async verifyEmail(token: string): Promise<User> {
    const row = await this.consumeEmailToken(token, 'VERIFY_EMAIL');
    const now = this.clock.now();
    await this.prisma.user.updateMany({
      where: { id: row.userId, emailVerifiedAt: null },
      data: { emailVerifiedAt: now },
    });
    await this.prisma.emailToken.updateMany({
      where: { userId: row.userId, type: 'VERIFY_EMAIL', usedAt: null },
      data: { usedAt: now },
    });
    return this.prisma.user.findUniqueOrThrow({ where: { id: row.userId } });
  }

  /**
   * Wrong password, unknown email and password-less accounts all get the same 401, after the same
   * argon2 work. Blocked accounts hear 403 only once the password was right.
   */
  async login(input: LoginRequest, meta: SessionMeta): Promise<{ user: User; session: SessionTokens }> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const passwordOk = await this.passwords.verify(user?.passwordHash ?? null, input.password);
    if (!user || !passwordOk || user.deletedAt !== null) throw invalidCredentials();
    if (user.blockedAt !== null) throw new AppError('AUTH_BLOCKED', 403);
    await this.twoFactor.checkSignIn(user, input.code);
    this.activity.record('USER_SIGNED_IN', user.id, null, 'password');
    return { user, session: await this.startSession(user, meta) };
  }

  /** The id of the live account with this email, if any. */
  async accountIdFor(email: string): Promise<string | undefined> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, deletedAt: true },
    });
    return user && user.deletedAt === null ? user.id : undefined;
  }

  /** Rotates the refresh token; blocked or deleted accounts lose the session instead. */
  async refresh(refreshToken: string, meta: SessionMeta): Promise<{ user: User; session: SessionTokens }> {
    const rotated = await this.refreshTokens.rotate(refreshToken, meta);
    const user = await this.prisma.user.findUnique({ where: { id: rotated.userId } });
    if (!user || user.deletedAt !== null || user.blockedAt !== null) {
      await this.refreshTokens.revokeFamily(rotated.token);
      if (user?.blockedAt) throw new AppError('AUTH_BLOCKED', 403);
      throw unauthenticated();
    }
    const accessToken = await this.accessTokens.issue(user, rotated.familyId);
    return { user, session: { accessToken, refreshToken: rotated.token } };
  }

  logout(refreshToken: string): Promise<void> {
    return this.refreshTokens.revokeFamily(refreshToken);
  }

  logoutEverywhere(userId: string): Promise<void> {
    return this.refreshTokens.revokeAll(userId);
  }

  /**
   * The Yoyo user behind a Google identity: the linked one; else the account with that email, now
   * linked; else a new confirmed account without a password. Blocked accounts get 403.
   */
  async signInWithGoogle(
    identity: GoogleIdentity,
    locale: Locale,
    provider: 'google' | 'apple' = GOOGLE,
  ): Promise<User> {
    let user: User;
    try {
      user = await this.resolveGoogleUser(identity, locale, provider);
    } catch (error) {
      // A parallel callback for the same person created the link or the account first: use theirs.
      if (!isUniqueViolation(error)) throw error;
      user = await this.resolveGoogleUser(identity, locale, provider);
    }
    if (user.deletedAt !== null) throw unauthenticated();
    if (user.blockedAt !== null) throw new AppError('AUTH_BLOCKED', 403);
    // Google can't ask for the app's code: an account with two-step sign-in uses email, password and code.
    if (this.twoFactor.enabled(user)) throw new AppError('AUTH_CODE_REQUIRED', 401);
    this.activity.record('USER_SIGNED_IN', user.id, null, provider);
    return user;
  }

  /** A Google or Apple identity → its user: the linked one, the one with that confirmed email, or a new one. */
  private async resolveGoogleUser(identity: GoogleIdentity, locale: Locale, provider: string): Promise<User> {
    const now = this.clock.now();
    const link = await this.prisma.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider, providerAccountId: identity.sub } },
      include: { user: true },
    });
    if (link) return link.user;

    const existing = await this.prisma.user.findUnique({ where: { email: identity.email } });
    if (existing) {
      const unconfirmed = existing.emailVerifiedAt === null;
      const user = await this.prisma.$transaction(async (tx) => {
        await tx.oAuthAccount.create({
          data: { userId: existing.id, provider, providerAccountId: identity.sub, createdAt: now },
        });
        if (!unconfirmed) return existing;
        // Whoever registered this email never proved the mailbox; Google just did. Their password goes.
        return tx.user.update({
          where: { id: existing.id },
          data: { emailVerifiedAt: now, passwordHash: null },
        });
      });
      if (unconfirmed) await this.refreshTokens.revokeAll(existing.id);
      return user;
    }

    const name = identity.name?.trim().slice(0, 60) || identity.email.split('@')[0]!.slice(0, 60);
    return this.prisma.user.create({
      data: {
        email: identity.email,
        name,
        // A username from the email; the birth date is asked before renting or lending.
        username: await generateUsername(this.prisma, identity.email.split('@')[0] ?? name),
        locale,
        emailVerifiedAt: now,
        createdAt: now,
        oauthAccounts: { create: { provider, providerAccountId: identity.sub, createdAt: now } },
      },
    });
  }

  /** For an account an administrator made without a password: the link to choose one (the reset link). */
  async sendSetPasswordLink(userId: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const token = await this.issueEmailToken(user.id, 'RESET_PASSWORD', PASSWORD_RESET_TTL_MS);
    void this.mail.sendPasswordReset(
      user,
      webLink(this.env.WEB_ORIGIN, user.locale, '/reset-password', token),
    );
  }

  /** Emails a reset link if the account exists. Callers answer 202 either way (no account enumeration). */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.deletedAt !== null) return;
    const token = await this.issueEmailToken(user.id, 'RESET_PASSWORD', PASSWORD_RESET_TTL_MS);
    void this.mail.sendPasswordReset(
      user,
      webLink(this.env.WEB_ORIGIN, user.locale, '/reset-password', token),
    );
  }

  /**
   * Sets the new password and ends every session (a stolen session must not survive a reset). The link
   * proves the user reads that mailbox, so the email counts as confirmed too.
   */
  async resetPassword(token: string, password: string): Promise<User> {
    const row = await this.consumeEmailToken(token, 'RESET_PASSWORD');
    const now = this.clock.now();
    const passwordHash = await this.passwords.hash(password);
    const current = await this.prisma.user.findUniqueOrThrow({ where: { id: row.userId } });
    const user = await this.prisma.user.update({
      where: { id: row.userId },
      data: { passwordHash, emailVerifiedAt: current.emailVerifiedAt ?? now },
    });
    await this.prisma.emailToken.updateMany({
      where: { userId: row.userId, type: 'RESET_PASSWORD', usedAt: null },
      data: { usedAt: now },
    });
    await this.refreshTokens.revokeAll(row.userId);
    return user;
  }

  /** A new confirmation link, unless the email is already confirmed. */
  async resendVerification(userId: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.emailVerifiedAt === null) await this.sendVerification(user);
  }

  async startSession(user: User, meta: SessionMeta): Promise<SessionTokens> {
    const refresh = await this.refreshTokens.issue(user.id, meta);
    const accessToken = await this.accessTokens.issue(user, refresh.familyId);
    return { accessToken, refreshToken: refresh.token };
  }

  /** Throws 429 once the account had its 5 confirmation emails of the day. */
  async sendVerification(user: User): Promise<void> {
    this.limiter.hit(RATE_LIMITS.verificationMail(user.id));
    const token = await this.issueEmailToken(user.id, 'VERIFY_EMAIL', EMAIL_VERIFICATION_TTL_MS);
    void this.mail.sendVerifyEmail(user, webLink(this.env.WEB_ORIGIN, user.locale, '/verify-email', token));
  }

  private async issueEmailToken(userId: string, type: EmailTokenType, ttlMs: number): Promise<string> {
    const now = this.clock.now();
    const token = randomBytes(32).toString('base64url');
    await this.prisma.emailToken.create({
      data: {
        userId,
        type,
        tokenHash: hashToken(token),
        expiresAt: new Date(now.getTime() + ttlMs),
        createdAt: now,
      },
    });
    return token;
  }

  /** Uses a link token exactly once: 410 TOKEN_USED when used before, 410 TOKEN_EXPIRED when too old. */
  private async consumeEmailToken(token: string, type: EmailTokenType): Promise<EmailToken> {
    const now = this.clock.now();
    const row = await this.prisma.emailToken.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!row || row.type !== type) throw invalidLink();
    if (row.usedAt !== null) throw new AppError('TOKEN_USED', 410);
    if (row.expiresAt <= now) throw new AppError('TOKEN_EXPIRED', 410);
    const claimed = await this.prisma.emailToken.updateMany({
      where: { id: row.id, usedAt: null },
      data: { usedAt: now },
    });
    if (claimed.count === 0) throw new AppError('TOKEN_USED', 410);
    return row;
  }
}
