"use client";

import React, { createContext, useContext } from "react";
import type { PublicUser } from "@/types/database";

const AuthContext = createContext<PublicUser | null>(null);

export function AuthProvider({
  user,
  children,
}: {
  user: PublicUser;
  children: React.ReactNode;
}) {
  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
}

export function useAuthUser(): PublicUser {
  const user = useContext(AuthContext);
  if (!user) {
    throw new Error("useAuthUser must be used within AuthProvider");
  }
  return user;
}
