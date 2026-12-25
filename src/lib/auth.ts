import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import * as appSchema from "./schema";
import * as authSchema from "./auth-schema";
import {
  authEmail,
  emailProviderConfigured,
  logEmailFallback,
  resetOrigin,
  sendEmail,
  withLiveOrigin,
} from "./email";

/**
 * Email verification is only enforced when a provider is configured to deliver
 * the verification link and the deployment opted in explicitly. Without one,
 * requiring it would lock every new account out of an email it can never
 * receive.
 */
const verificationEnabled =
  emailProviderConfigured() && process.env.EMAIL_VERIFICATION_ENABLED === "true";

/**
 * The hosts better-auth is allowed to serve. When the public URL is known the
 * list is narrow, so a forged `Host` header cannot be used to build links to
 * an attacker's domain. Local development keeps the wide list.
 */
function allowedHosts(): string[] {
  const configured = (process.env.BETTER_AUTH_URL ?? "").trim();
  if (!configured) return ["*"];
  const hosts = new Set<string>();
  try {
    hosts.add(new URL(configured).host);
  } catch {
    return ["*"];
  }
  if (process.env.NODE_ENV !== "production") {
    hosts.add("localhost:3000");
    hosts.add("localhost:4000");
  }
  return [...hosts];
}

/** The live public origin, used for links and origin checks. */
function publicOrigin(): string {
  const configured = (process.env.BETTER_AUTH_URL ?? "").trim();
  if (!configured) return "";
  try {
    const url = new URL(configured);
    return url.origin;
  } catch {
    return "";
  }
}

export const auth = betterAuth({
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: false,
      },
    },
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { ...appSchema, ...authSchema },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: verificationEnabled,
    revokeSessionsOnPasswordReset: true,
    // A reset token is valid for one hour and can only be used once:
    // better-auth stores it in the `verification` table with an expiry and
    // consumes (deletes) the row the moment the password is changed.
    resetPasswordTokenExpiresIn: 3600,
    sendResetPassword: async ({ user, url }, request) => {
      // Always point the link at the live WEALTHOS domain: the configured
      // public URL when there is one, otherwise the origin the request
      // actually arrived on. Never a preview host or a local dev server.
      const origin = resetOrigin(request?.headers);
      const resetUrl = withLiveOrigin(url, origin);
      const { html, text } = authEmail({
        heading: "Reset your password",
        sentence:
          "Someone asked to reset the password for this WEALTHOS account. This link works once and expires in one hour.",
        url: resetUrl,
        action: "Reset password",
      });
      logEmailFallback("password reset", user.email, resetUrl);
      await sendEmail({
        to: user.email,
        subject: "Reset your WEALTHOS password",
        html,
        text,
        linkUrl: resetUrl,
      });
    },
    onExistingUserSignUp: async ({ user }, request) => {
      const origin = request?.url ? new URL(request.url).origin : (process.env.BETTER_AUTH_URL ?? "");
      const signInUrl = withLiveOrigin(`${origin}/auth/sign-in`);
      const { html, text } = authEmail({
        heading: "You already have a WEALTHOS account",
        sentence:
          "Someone tried to sign up with this email address. If that was you, sign in instead. If it was not, you can ignore this email.",
        url: signInUrl,
        action: "Sign in",
      });
      await sendEmail({
        to: user.email,
        subject: "You already have a WEALTHOS account",
        html,
        text,
        linkUrl: signInUrl,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: verificationEnabled,
    sendOnSignIn: verificationEnabled,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      const verifyUrl = withLiveOrigin(url);
      const { html, text } = authEmail({
        heading: "Verify your email address",
        sentence:
          "Confirm your email to activate your WEALTHOS account. This link expires in one hour.",
        url: verifyUrl,
        action: "Verify email",
      });
      logEmailFallback("email verification", user.email, verifyUrl);
      await sendEmail({
        to: user.email,
        subject: "Verify your WEALTHOS email address",
        html,
        text,
        linkUrl: verifyUrl,
      });
    },
  },
  baseURL: {
    allowedHosts: allowedHosts(),
    // The live origin is known, so trust it exactly. Without one (local
    // development) keep trusting both http and https so the plain dev server
    // passes the same origin check as the deployed site.
    protocol: publicOrigin() ? "https" : "auto",
    fallback: process.env.BETTER_AUTH_URL,
  },
  rateLimit: {
    // Enabled on the live deployment. Local development and the automated
    // checks stay unlimited so they never trip a limiter by accident.
    enabled: process.env.NODE_ENV === "production",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 10 },
      "/request-password-reset": { window: 300, max: 5 },
      "/reset-password": { window: 300, max: 10 },
      "/send-verification-email": { window: 300, max: 5 },
      "/change-password": { window: 300, max: 10 },
    },
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
    // Railway (and other proxies) terminate TLS upstream: honour the
    // forwarded protocol and host so links and cookies use the live domain.
    // Only enabled when the live origin is configured, so local development
    // keeps trusting the plain request host.
    trustedProxyHeaders: Boolean(publicOrigin()),
  },
  secret: process.env.BETTER_AUTH_SECRET,
});

export type Session = typeof auth.$Infer.Session;
