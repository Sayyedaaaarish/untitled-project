import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import * as appSchema from "./schema";
import * as authSchema from "./auth-schema";
import {
  authEmail,
  emailProviderConfigured,
  logEmailFallback,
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
    sendResetPassword: async ({ user, url }) => {
      // Always point the link at the live WEALTHOS domain when one is set,
      // never at a local dev server or a preview host.
      const resetUrl = withLiveOrigin(url);
      const { html, text } = authEmail({
        heading: "Reset your password",
        sentence:
          "Someone asked to reset the password for this WEALTHOS account. This link expires in one hour.",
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
    allowedHosts: ["*"],
    // "auto" trusts both http and https origins, so local development over
    // http passes the same origin check as the deployed preview.
    protocol: "auto",
    fallback: process.env.BETTER_AUTH_URL,
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
    },
    // Railway (and other proxies) terminate TLS upstream: honour the
    // forwarded protocol and host so links and cookies use the live domain.
    // Only enabled when the live origin is configured, so local development
    // keeps trusting the plain request host.
    trustedProxyHeaders: Boolean(process.env.BETTER_AUTH_URL?.trim()),
  },
  secret: process.env.BETTER_AUTH_SECRET,
});

export type Session = typeof auth.$Infer.Session;
