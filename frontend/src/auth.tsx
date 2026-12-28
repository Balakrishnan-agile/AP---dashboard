import { createContext, useContext, useState, type ReactNode } from "react";

export type Role = "AP Executive" | "Financial Head";

export interface CurrentUser {
  email: string;
  name: string;
  role: Role;
}

// DEVELOPMENT ONLY: the sample users used for testing.
// Replaced by Microsoft sign-in in a later step.
export const USERS: CurrentUser[] = [
  { email: "asha.real@yourcompany.com", name: "Asha Menon", role: "AP Executive" },
  { email: "ravi.real@yourcompany.com", name: "Ravi Kumar", role: "Financial Head" },
  { email: "arun.real@yourcompany.com", name: "Arun Akash", role: "AP Executive" },
];

interface AuthValue {
  user: CurrentUser;
  setUserEmail: (email: string) => void;
  canWrite: boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState(USERS[0].email);
  const user = USERS.find((u) => u.email === email) ?? USERS[0];

  const value: AuthValue = {
    user,
    setUserEmail: setEmail,
    canWrite: user.role === "AP Executive",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}