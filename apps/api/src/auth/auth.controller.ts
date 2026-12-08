import { createZodDto as zodDto } from 'nestjs-zod';
import { PrismaService } from '../prisma/prisma.service';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Logger,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBody,
  ApiFoundResponse,
  ApiNoContentResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  DEFAULT_LOCALE,
  isLocale,
  RefreshRequestSchema,
  type OAuthErrorCode,
  type ProvidersResponse,
  type PublicUser,
  type RefreshResponse,
  type UserResponse,
  UsernameCheckQuerySchema,
  UsernameCheckSchema,
  UsernameSchema,
  type UsernameCheck,
} from '@yoyo/shared';
import type { Request, Response } from 'express';
import { ZodResponse } from 'nestjs-zod';
import { AppError } from '../common/app-error';
import { ApiErrors } from '../common/api-errors';
import { parseOptionalBody } from '../common/parse-body';
import { RateLimiter } from '../common/rate-limiter';
import { RATE_LIMITS } from '../common/rate-limits';
import { clientIp, sessionMeta } from '../common/request-meta';
import { ENV, type Env } from '../config/env';
import { SMS_PROVIDER, type SmsProvider } from '../sms/sms.provider';
import {
  EmailTokenDto,
  ForgotPasswordDto,
  GoogleCallbackQueryDto,
  GoogleStartQueryDto,
  LoginDto,
  ProvidersResponseDto,
  RefreshDto,
  RefreshResponseDto,
  RegisterDto,
  ResetPasswordDto,
  UserResponseDto,
} from './auth.dto';
import {
  APPLE_COOKIE,
  APPLE_STATE_TTL_SECONDS,
  AppleOAuthService,
  appleCookieOptions,
  type AppleAttempt,
} from './apple-oauth.service';
import { AuthGuard } from './auth.guard';
import { AuthService, localeFromPath } from './auth.service';
import { clearAuthCookies, DEVICE_COOKIE, REFRESH_COOKIE, setAuthCookies, setDeviceCookie } from './cookies';
import { DeviceCookieService, type Device } from './device-cookie.service';
import {
  GoogleOAuthService,
  OAUTH_COOKIE,
  OAUTH_COOKIE_PATH,
  OAUTH_STATE_TTL_SECONDS,
  safeReturnTo,
  type OAuthAttempt,
} from './google-oauth.service';
import { CurrentUser } from './current-user.decorator';
import { toPublicUser } from './public-user';

function readCookie(req: Request, name: string): string | undefined {
  return (req.cookies as Record<string, string | undefined> | undefined)?.[name] || undefined;
}

const refreshCookie = (req: Request) => readCookie(req, REFRESH_COOKIE);

/** next-intl remembers the visitor's language in this cookie on the site's own origin. */
const SITE_LOCALE_COOKIE = 'NEXT_LOCALE';

/** `/lv/items?x=1` → `{ prefix: '/lv', path: '/items?x=1' }`; English has no prefix. */
function splitLocalePrefix(returnTo: string): { prefix: string; path: string } {
  const locale = localeFromPath(returnTo);
  if (locale === DEFAULT_LOCALE || !returnTo.startsWith(`/${locale}`)) return { prefix: '', path: returnTo };
  const rest = returnTo.slice(locale.length + 1);
  return { prefix: `/${locale}`, path: rest.startsWith('/') ? rest : `/${rest}` };
}
const googleDisabled = () =>
  new AppError('AUTH_PROVIDER_DISABLED', 404, 'Sign-in with Google is not available');

class UsernameCheckDto extends zodDto(UsernameCheckSchema) {}
class UsernameCheckQueryDto extends zodDto(UsernameCheckQuerySchema) {}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger('AuthController');

  constructor(
    private readonly auth: AuthService,
    private readonly google: GoogleOAuthService,
    private readonly apple: AppleOAuthService,
    private readonly limiter: RateLimiter,
    private readonly devices: DeviceCookieService,
    private readonly prisma: PrismaService,
    @Inject(ENV)
    private readonly env: Pick<
      Env,
      'NODE_ENV' | 'WEB_ORIGIN' | 'REGISTRATION_HOURLY_CAP' | 'LOGIN_EMAIL_HOURLY_CAP' | 'IDENTITY_REQUIRED'
    >,
    @Inject(SMS_PROVIDER) private readonly sms: SmsProvider | null,
  ) {}

  private get secureCookies(): boolean {
    return this.env.NODE_ENV === 'production';
  }

  /** The device cookie this browser sent, if it is valid and belongs to the account with `email`. */
  private async knownDevice(req: Request, email: string): Promise<Device | null> {
    const device = await this.devices.read(readCookie(req, DEVICE_COOKIE));
    if (!device) return null;
    return (await this.auth.accountIdFor(email)) === device.userId ? device : null;
  }

  /** (Re)sets the device cookie after a successful sign-in, keeping the device id of this account. */
  private async rememberDevice(req: Request, res: Response, userId: string): Promise<void> {
    const previous = await this.devices.read(readCookie(req, DEVICE_COOKIE));
    const deviceId = previous?.userId === userId ? previous.deviceId : undefined;
    setDeviceCookie(res, await this.devices.issue(userId, deviceId), this.secureCookies);
  }

  /** Is this username free? (the registration and profile forms ask as you type) */
  @Get('username-available')
  @ZodResponse({ status: 200, type: UsernameCheckDto, description: 'Whether the username is free' })
  async usernameAvailable(@Query() query: UsernameCheckQueryDto): Promise<UsernameCheck> {
    const parsed = UsernameSchema.safeParse(query.username);
    if (!parsed.success) return { available: false, reason: 'INVALID' };
    const taken = await this.prisma.user.findUnique({
      where: { username: parsed.data },
      select: { id: true },
    });
    return { available: taken === null, reason: taken ? 'TAKEN' : null };
  }

  @Get('providers')
  @ZodResponse({
    status: 200,
    type: ProvidersResponseDto,
    description: 'Sign-in methods this deployment offers',
  })
  providers(): ProvidersResponse {
    return {
      google: this.google.enabled,
      apple: this.apple.enabled,
      phone: this.sms !== null,
      identityRequired: this.env.IDENTITY_REQUIRED,
    };
  }

  @Get('google')
  @ApiFoundResponse({ description: 'Redirect to Google’s consent screen' })
  @ApiErrors(400, 404)
  async googleStart(@Query() query: GoogleStartQueryDto, @Res() res: Response): Promise<void> {
    if (!this.google.enabled) throw googleDisabled();
    const { url, cookie } = await this.google.start(safeReturnTo(query.returnTo));
    res.cookie(OAUTH_COOKIE, cookie, {
      httpOnly: true,
      sameSite: 'lax', // sent on Google's top-level redirect back to us
      secure: this.secureCookies,
      path: OAUTH_COOKIE_PATH,
      maxAge: OAUTH_STATE_TTL_SECONDS * 1000,
    });
    res.redirect(302, url);
  }

  /**
   * Google sends the browser back here (through the site's /api proxy) with `code` and `state`.
   * A failed attempt goes back to the site's sign-in page with `?oauthError=CODE` (and `next`), so the
   * person reads what happened in their language instead of a JSON body.
   */
  @Get('google/callback')
  @ApiFoundResponse({
    description:
      'Signed in (session cookies) and sent to the page the user started from; or, if the sign-in failed, ' +
      'sent to the site’s /login?oauthError=OAUTH_CANCELLED|OAUTH_STATE_INVALID|OAUTH_FAILED|AUTH_BLOCKED|AUTH_CODE_REQUIRED',
  })
  @ApiErrors(404)
  async googleCallback(
    @Query() query: GoogleCallbackQueryDto,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    if (!this.google.enabled) throw googleDisabled();
    // One attempt, one use: the cookie goes whatever happens next.
    res.cookie(OAUTH_COOKIE, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.secureCookies,
      path: OAUTH_COOKIE_PATH,
      maxAge: 0,
    });

    let attempt: OAuthAttempt;
    try {
      attempt = await this.google.readAttempt(readCookie(req, OAUTH_COOKIE), query.state);
    } catch {
      // No trustworthy returnTo: the language the site last showed this browser, if it said.
      const locale = readCookie(req, SITE_LOCALE_COOKIE);
      this.backToLogin(
        res,
        'OAUTH_STATE_INVALID',
        locale && isLocale(locale) && locale !== DEFAULT_LOCALE ? `/${locale}` : '/',
      );
      return;
    }
    if (query.error) {
      this.backToLogin(res, 'OAUTH_CANCELLED', attempt.returnTo); // cancelled on Google's screen: still signed out
      return;
    }

    try {
      if (!query.code) throw new AppError('OAUTH_FAILED', 400, 'Google sent no code');
      const identity = await this.google.identify(query.code, attempt);
      const user = await this.auth.signInWithGoogle(identity, localeFromPath(attempt.returnTo));
      setAuthCookies(res, await this.auth.startSession(user, sessionMeta(req)), this.secureCookies);
    } catch (error) {
      if (!(error instanceof AppError)) {
        this.logger.error(
          `Google sign-in failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
        );
      }
      const code =
        error instanceof AppError && (error.code === 'AUTH_BLOCKED' || error.code === 'AUTH_CODE_REQUIRED')
          ? error.code
          : 'OAUTH_FAILED';
      this.backToLogin(res, code, attempt.returnTo);
      return;
    }
    res.redirect(302, `${this.env.WEB_ORIGIN}${attempt.returnTo}`);
  }

  /** Sign in with Apple: off unless configured (owner, 2026-11-16). */
  @Get('apple')
  @ApiFoundResponse({ description: 'Redirect to Apple’s sign-in screen' })
  @ApiErrors(400, 404)
  async appleStart(@Query() query: GoogleStartQueryDto, @Res() res: Response): Promise<void> {
    if (!this.apple.enabled) throw new AppError('NOT_FOUND', 404, 'Apple sign-in is not configured');
    const { url, cookie } = await this.apple.start(safeReturnTo(query.returnTo));
    // Apple comes back with a cross-site POST: only a SameSite=None (and so Secure) cookie travels with it.
    res.cookie(APPLE_COOKIE, cookie, appleCookieOptions(this.secureCookies, APPLE_STATE_TTL_SECONDS));
    res.redirect(302, url);
  }

  /** Apple posts `code`, `state` and, the first time, `user` (the name) here (form_post). */
  @Post('apple/callback')
  @HttpCode(302)
  @ApiFoundResponse({ description: 'Signed in and sent back, or sent to /login?oauthError=…' })
  @ApiErrors(404)
  async appleCallback(
    @Body() body: Record<string, string | undefined>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    if (!this.apple.enabled) throw new AppError('NOT_FOUND', 404, 'Apple sign-in is not configured');
    res.cookie(APPLE_COOKIE, '', appleCookieOptions(this.secureCookies, 0));
    let attempt: AppleAttempt;
    try {
      attempt = await this.apple.readAttempt(
        readCookie(req, APPLE_COOKIE),
        typeof body?.state === 'string' ? body.state : undefined,
      );
    } catch {
      const locale = readCookie(req, SITE_LOCALE_COOKIE);
      this.backToLogin(
        res,
        'OAUTH_STATE_INVALID',
        locale && isLocale(locale) && locale !== DEFAULT_LOCALE ? `/${locale}` : '/',
      );
      return;
    }
    if (body?.error) {
      this.backToLogin(res, 'OAUTH_CANCELLED', attempt.returnTo);
      return;
    }
    try {
      if (typeof body?.code !== 'string') throw new AppError('OAUTH_FAILED', 400, 'Apple sent no code');
      const identity = await this.apple.identify(
        body.code,
        attempt,
        typeof body.user === 'string' ? body.user : undefined,
      );
      const user = await this.auth.signInWithGoogle(identity, localeFromPath(attempt.returnTo), 'apple');
      setAuthCookies(res, await this.auth.startSession(user, sessionMeta(req)), this.secureCookies);
    } catch (error) {
      if (!(error instanceof AppError))
        this.logger.error(
          `Apple sign-in failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
        );
      const code =
        error instanceof AppError && (error.code === 'AUTH_BLOCKED' || error.code === 'AUTH_CODE_REQUIRED')
          ? error.code
          : 'OAUTH_FAILED';
      this.backToLogin(res, code, attempt.returnTo);
      return;
    }
    res.redirect(302, `${this.env.WEB_ORIGIN}${attempt.returnTo}`);
  }

  /** `https://site/lv/login?oauthError=CODE&next=/items` for a returnTo of `/lv/items`. */
  private backToLogin(res: Response, code: OAuthErrorCode, returnTo: string): void {
    const { prefix, path } = splitLocalePrefix(returnTo);
    const params = new URLSearchParams({ oauthError: code });
    if (path !== '/') params.set('next', path);
    res.redirect(302, `${this.env.WEB_ORIGIN}${prefix}/login?${params}`);
  }

  @Post('register')
  @ZodResponse({
    status: 201,
    type: UserResponseDto,
    description: 'Account created and signed in (session cookies)',
  })
  @ApiErrors(400, 403, 409, 429)
  async register(
    @Body() body: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponse> {
    this.limiter.hit(RATE_LIMITS.register(clientIp(req), this.env.REGISTRATION_HOURLY_CAP));
    const { user, session } = await this.auth.register(body, sessionMeta(req));
    setAuthCookies(res, session, this.secureCookies);
    await this.rememberDevice(req, res, user.id);
    return { user: toPublicUser(user) };
  }

  @Post('verify-email')
  @ZodResponse({ status: 200, type: UserResponseDto, description: 'Email confirmed' })
  @ApiErrors(400, 403, 410)
  async verifyEmail(@Body() body: EmailTokenDto): Promise<UserResponse> {
    return { user: toPublicUser(await this.auth.verifyEmail(body.token)) };
  }

  @Post('resend-verification')
  @HttpCode(202)
  @UseGuards(AuthGuard)
  @ApiAcceptedResponse({ description: 'A new confirmation link is on its way (none if already confirmed)' })
  @ApiErrors(401, 403, 429)
  async resendVerification(@CurrentUser() user: PublicUser): Promise<void> {
    this.limiter.hit(RATE_LIMITS.resendVerification(user.id));
    await this.auth.resendVerification(user.id);
  }

  @Post('forgot-password')
  @HttpCode(202)
  @ApiAcceptedResponse({
    description: 'If the account exists, a reset link is on its way (same answer either way)',
  })
  @ApiErrors(400, 403, 429)
  async forgotPassword(@Body() body: ForgotPasswordDto, @Req() req: Request): Promise<void> {
    this.limiter.hit(RATE_LIMITS.forgotPassword(clientIp(req), body.email));
    await this.auth.forgotPassword(body.email);
  }

  @Post('reset-password')
  @ZodResponse({ status: 200, type: UserResponseDto, description: 'Password changed; every session ended' })
  @ApiErrors(400, 403, 410)
  async resetPassword(
    @Body() body: ResetPasswordDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponse> {
    const user = await this.auth.resetPassword(body.token, body.password);
    clearAuthCookies(res, this.secureCookies); // whatever session this browser had is gone now
    return { user: toPublicUser(user) };
  }

  @Post('login')
  @ZodResponse({ status: 200, type: UserResponseDto, description: 'Signed in (session cookies)' })
  @ApiErrors(400, 401, 403, 429)
  async login(
    @Body() body: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponse> {
    const device = await this.knownDevice(req, body.email);
    this.limiter.hit(
      device
        ? RATE_LIMITS.loginFromDevice(clientIp(req), body.email, device.deviceId)
        : RATE_LIMITS.login(clientIp(req), body.email, this.env.LOGIN_EMAIL_HOURLY_CAP),
    );
    const { user, session } = await this.auth.login(body, sessionMeta(req));
    setAuthCookies(res, session, this.secureCookies);
    await this.rememberDevice(req, res, user.id);
    return { user: toPublicUser(user) };
  }

  /**
   * Renews the session. The site relies on the yoyo_rt cookie and gets only `{ user }`; apps send
   * `{ refreshToken }` (or a Bearer header) and get the new tokens in the body too.
   */
  @Post('refresh')
  @ApiBody({ type: RefreshDto, required: false })
  @ZodResponse({
    status: 200,
    type: RefreshResponseDto,
    description: 'New session tokens (cookies; body for apps)',
  })
  @ApiErrors(400, 401, 403)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<RefreshResponse> {
    const body = parseOptionalBody(RefreshRequestSchema, req.body);
    const presented = body.refreshToken ?? refreshCookie(req);
    try {
      if (!presented) throw new AppError('AUTH_UNAUTHENTICATED', 401);
      const { user, session } = await this.auth.refresh(presented, sessionMeta(req));
      setAuthCookies(res, session, this.secureCookies);
      const forApp = body.refreshToken !== undefined || req.get('authorization') !== undefined;
      return forApp ? { user: toPublicUser(user), ...session } : { user: toPublicUser(user) };
    } catch (error) {
      // A dead session must not linger in the browser; a passing server error must not sign anyone out.
      if (error instanceof AppError) clearAuthCookies(res, this.secureCookies);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(204)
  @ApiBody({ type: RefreshDto, required: false })
  @ApiNoContentResponse({ description: 'This session ended; cookies cleared' })
  @ApiErrors(400, 403)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const body = parseOptionalBody(RefreshRequestSchema, req.body);
    const presented = body.refreshToken ?? refreshCookie(req);
    if (presented) await this.auth.logout(presented);
    clearAuthCookies(res, this.secureCookies);
  }

  @Post('logout-all')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiNoContentResponse({ description: 'Every session of the user ended; cookies cleared' })
  @ApiErrors(401, 403)
  async logoutAll(@CurrentUser() user: PublicUser, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.auth.logoutEverywhere(user.id);
    clearAuthCookies(res, this.secureCookies);
  }
}
