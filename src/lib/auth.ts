import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { storeAdminToken } from "./token-store";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      authorization: {
        params: {
          access_type: "offline",
          prompt: "consent",
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/calendar.readonly",
          ].join(" "),
        },
      },
    }),
  ],

  callbacks: {
    async signIn({ account, profile }) {
      const allowedEmail = process.env.ADMIN_EMAIL;
      if (profile?.email !== allowedEmail) return false;

      if (account?.refresh_token) {
        await storeAdminToken(account.refresh_token);
      }

      return true;
    },

    async session({ session, token }) {
      if (token.email) session.user.email = token.email as string;
      return session;
    },
  },

  pages: {
    signIn: "/signin",
    error: "/signin",
  },
});
