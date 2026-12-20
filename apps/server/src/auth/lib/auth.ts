/* eslint-disable @typescript-eslint/no-explicit-any */
import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { account, db, session, user, verification } from "../../db/index.js";
import { isProduction, origins } from "./origins.js";

const betterAuthSecret = process.env.BETTER_AUTH_SECRET;
if (!betterAuthSecret) {
  throw new Error("Missing required environment variable: BETTER_AUTH_SECRET");
}

const betterAuthUrl = process.env.BETTER_AUTH_URL;
if (!betterAuthUrl) {
  throw new Error("Missing required environment variable: BETTER_AUTH_URL");
}

const isHttps = betterAuthUrl.startsWith("https://");
const cookieDomain = process.env.COOKIE_DOMAIN;
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
const githubClientId = process.env.GITHUB_CLIENT_ID?.trim();
const githubClientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();

const socialProviders = {
  ...(googleClientId && googleClientSecret
    ? {
        google: {
          clientId: googleClientId,
          clientSecret: googleClientSecret,
        },
      }
    : {}),
  ...(githubClientId && githubClientSecret
    ? {
        github: {
          clientId: githubClientId,
          clientSecret: githubClientSecret,
        },
      }
    : {}),
};

export const auth = betterAuth({
  secret: betterAuthSecret,
  baseURL: betterAuthUrl,
  trustedOrigins: [...origins, "nemo://", "nemo://**", "exp://", "exp://**"],
  plugins: [expo()],
  advanced: {
    useSecureCookies: isProduction || isHttps,
    ...(isHttps
      ? {
          defaultCookieAttributes: {
            sameSite: "none",
            secure: true,
          },
        }
      : {}),
    crossSubDomainCookies: {
      enabled: isProduction && Boolean(cookieDomain),
      domain: cookieDomain || undefined,
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 60, // 1 hour
    },
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user,
      session,
      account,
      verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
  },
  ...(Object.keys(socialProviders).length > 0 ? { socialProviders } : {}),
  onError: (error: any) => {
    console.error("Better Auth Error:", error.message);
    return {
      status: "error",
      message: error.message,
      redirect: origins[0],
    };
  },
});

export type Auth = typeof auth;
