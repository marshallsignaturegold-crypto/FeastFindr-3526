import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Loader2, Moon, Sun } from "lucide-react";
import { client } from "../lib/api";
import { useSession, authModal, signOut } from "../lib/session";
import { useTheme } from "../components/theme";
import { Layout } from "../components/layout";
import { Avatar } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { toast } from "../components/ui/toast";
import { authClient } from "../lib/auth";

export default function Settings() {
  const { user, isAuthed, isPending } = useSession();
  const [, navigate] = useLocation();
  const { theme, toggle } = useTheme();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isPending && !isAuthed) { authModal.open(); navigate("/"); }
  }, [isPending, isAuthed]);

  useEffect(() => {
    if (user) {
      setName(user.name ?? "");
      setUsername(user.username ?? "");
      setBio(user.bio ?? "");
      setCoverUrl(user.coverUrl ?? "");
    }
  }, [user]);

  if (!user) return <Layout><div className="flex justify-center py-32"><Loader2 className="size-8 animate-spin text-muted-foreground" /></div></Layout>;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await client.users.updateProfile({
        name: name.trim() || undefined,
        username: username.trim() || undefined,
        bio: bio.trim() || undefined,
        coverUrl: coverUrl.trim() || undefined,
      });
      await authClient.getSession({ query: { disableCookieCache: true } });
      toast("Profile updated");
    } catch (err) {
      toast(err instanceof Error && err.message.includes("taken") ? "Username already taken" : "Could not save", "error");
    } finally {
      setSaving(false);
    }
  }

  const field = "w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/40";

  return (
    <Layout>
      <h1 className="mb-6 font-display text-3xl font-semibold">Settings</h1>

      <div className="mb-6 rounded-2xl border p-5">
        <h2 className="mb-4 font-semibold">Profile</h2>
        <div className="mb-5 flex items-center gap-4">
          <Avatar name={user.name} image={user.image} seed={user.id} size={64} />
          <div>
            <div className="font-medium">{user.name}</div>
            <div className="text-sm text-muted-foreground">{user.email}</div>
          </div>
        </div>
        <form onSubmit={save} className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Display name</label>
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Username</label>
            <input className={field} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="yourhandle" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Bio</label>
            <textarea className={field} rows={3} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell people what you're into…" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Cover image URL</label>
            <input className={field} value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://…" />
          </div>
          <Button type="submit" disabled={saving} className="rounded-full">
            {saving ? <Loader2 className="size-4 animate-spin" /> : "Save changes"}
          </Button>
        </form>
      </div>

      <div className="mb-6 flex items-center justify-between rounded-2xl border p-5">
        <div>
          <h2 className="font-semibold">Appearance</h2>
          <p className="text-sm text-muted-foreground">Switch between light and dark mode.</p>
        </div>
        <Button variant="outline" onClick={toggle} className="rounded-full">
          {theme === "dark" ? <><Sun className="size-4" /> Light</> : <><Moon className="size-4" /> Dark</>}
        </Button>
      </div>

      <div className="flex items-center justify-between rounded-2xl border p-5">
        <div>
          <h2 className="font-semibold">Account</h2>
          <p className="text-sm text-muted-foreground">Sign out of FeastFind.</p>
        </div>
        <Button variant="outline" onClick={() => signOut()} className="rounded-full text-destructive hover:bg-destructive/10">
          Sign out
        </Button>
      </div>
    </Layout>
  );
}
