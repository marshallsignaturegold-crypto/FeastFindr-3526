import { authClient } from "./auth";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  username?: string | null;
  bio?: string | null;
  coverUrl?: string | null;
  isCreator?: boolean | null;
  role?: string | null;
};

/** Reactive session hook. Returns { user, isPending, isAuthed }. */
export function useSession() {
  const { data, isPending } = authClient.useSession();
  const user = (data?.user ?? null) as SessionUser | null;
  return { user, isPending, isAuthed: !!user };
}

export async function signOut() {
  await authClient.signOut();
  window.location.href = "/";
}

// ---- global auth-modal store (opened from anywhere) -------------------------
type Listener = () => void;
let open = false;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

export const authModal = {
  open: () => {
    open = true;
    emit();
  },
  close: () => {
    open = false;
    emit();
  },
  isOpen: () => open,
  subscribe: (l: Listener) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

/** Returns a guard: runs `fn` if authed, otherwise opens the auth modal. */
export function useAuthGate() {
  const { isAuthed } = useSession();
  return (fn: () => void) => {
    if (isAuthed) fn();
    else authModal.open();
  };
}
