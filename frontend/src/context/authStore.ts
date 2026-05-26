import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "ADMIN" | "TL" | "USER";
export interface User { id: number; name: string; email: string; role: Role; team_id: number | null; }

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null, user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: "rag-auth" }
  )
);
