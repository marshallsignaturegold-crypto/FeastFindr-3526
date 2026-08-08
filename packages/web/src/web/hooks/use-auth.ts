import { create } from "zustand";
import { authClient } from "../lib/auth";

/** Reactive Better Auth session. */
export function useSession() {
  return authClient.useSession();
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  username?: string | null;
  role?: string | null;
  isCreator?: boolean | null;
};

// Sign-in prompt modal — global open state so any gated action can trigger it.
type AuthModalState = { open: boolean; reason: string; show: (reason?: string) => void; hide: () => void };
export const useAuthModal = create<AuthModalState>((set) => ({
  open: false,
  reason: "",
  show: (reason = "Sign in to continue") => set({ open: true, reason }),
  hide: () => set({ open: false }),
}));
