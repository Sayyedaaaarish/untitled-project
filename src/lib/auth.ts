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
} from "./email";

/**
 * Email verification is only enforced when a provider is configured to deliver
 * the verification link. Without one, requiring it would lock every new account
 * out of an email it can never receive.
 */
const verificationEnabled = emailProviderConfigured();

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
      const { html, text } = authEmail({
        heading: "Reset your password",
        sentence:
          "Someone asked to reset the password for this WEALTHOS account. This link expires in one hour.",
        url,
        action: "Reset password",
      });
      logEmailFallback("password reset", user.email, url);
      void sendEmail({
        to: user.email,
        subject: "Reset your WEALTHOS password",
        html,
        text,
        linkUrl: url,
      });
    },
    onExistingUserSignUp: async ({ user }, request) => {
      const origin = request?.url ? new URL(request.url).origin : (process.env.BETTER_AUTH_URL ?? "");
      const { html, text } = authEmail({
        heading: "You already have a WEALTHOS account",
        sentence:
          "Someone tried to sign up with this email address. If that was you, sign in instead. If it was not, you can ignore this email.",
        url: `${origin}/auth/sign-in`,
        action: "Sign in",
      });
      void sendEmail({
        to: user.email,
        subject: "You already have a WEALTHOS account",
        html,
        text,
        linkUrl: `${origin}/auth/sign-in`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: verificationEnabled,
    sendOnSignIn: verificationEnabled,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      const { html, text } = authEmail({
        heading: "Verify your email address",
        sentence:
          "Confirm your email to activate your WEALTHOS account. This link expires in one hour.",
        url,
        action: "Verify email",
      });
      logEmailFallback("email verification", user.email, url);
      void sendEmail({
        to: user.email,
        subject: "Verify your WEALTHOS email address",
        html,
        text,
        linkUrl: url,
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
  },
  secret: process.env.BETTER_AUTH_SECRET,
});

export type Session = typeof auth.$Infer.Session;
