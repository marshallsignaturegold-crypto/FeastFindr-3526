import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { UploadCloud, Loader2, X } from "lucide-react";
import { client } from "../lib/api";
import { useSession, authModal } from "../lib/session";
import { CATEGORIES } from "../lib/format";
import { Layout } from "../components/layout";
import { Button } from "../components/ui/button";
import { toast } from "../components/ui/toast";

const UPLOAD_CATEGORIES = CATEGORIES.filter((c) => c !== "Featured Discounts");

export default function Create() {
  const { isAuthed, isPending } = useSession();
  const [, navigate] = useLocation();
  const fileRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [media, setMedia] = useState<{ url: string; w: number; h: number } | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("Dinner");
  const [tags, setTags] = useState("");
  const [location, setLocation] = useState("");
  const [price, setPrice] = useState("");
  const [discount, setDiscount] = useState("");

  useEffect(() => {
    if (!isPending && !isAuthed) {
      authModal.open();
      navigate("/");
    }
  }, [isPending, isAuthed]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast("Please choose an image", "error"); return; }
    setUploading(true);
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    try {
      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
        img.src = localUrl;
      });
      const { url, publicUrl } = await client.upload.presign({ filename: file.name, contentType: file.type });
      const res = await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      if (!res.ok) throw new Error("upload failed");
      setMedia({ url: publicUrl, w: dims.w, h: dims.h });
    } catch {
      toast("Upload failed — try again", "error");
      setPreview(null);
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!media) { toast("Add an image first", "info"); return; }
    if (!title.trim()) { toast("Add a title", "info"); return; }
    setSubmitting(true);
    try {
      const pin = await client.pins.create({
        title: title.trim(),
        description: description.trim() || undefined,
        mediaUrl: media.url,
        width: media.w,
        height: media.h,
        category,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        location: location.trim() || undefined,
        price: price ? Number(price) : undefined,
        discountPercent: discount ? Number(discount) : undefined,
      });
      toast("Pin published!");
      navigate(`/pin/${pin.id}`);
    } catch {
      toast("Could not publish", "error");
    } finally {
      setSubmitting(false);
    }
  }

  const field = "w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/40";

  return (
    <Layout>
      <h1 className="mb-1 font-display text-3xl font-semibold">Create a pin</h1>
      <p className="mb-6 text-muted-foreground">Share a dish, spot, drink or stay worth discovering.</p>

      <form onSubmit={submit} className="grid gap-6 md:grid-cols-2">
        {/* upload */}
        <div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          {preview ? (
            <div className="relative overflow-hidden rounded-2xl border">
              <img src={preview} className="w-full object-cover" />
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <Loader2 className="size-8 animate-spin text-white" />
                </div>
              )}
              <button
                type="button"
                onClick={() => { setPreview(null); setMedia(null); }}
                className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed text-muted-foreground transition-colors hover:border-primary hover:bg-accent/40"
            >
              <UploadCloud className="size-10" />
              <div className="text-center">
                <p className="font-medium text-foreground">Click to upload</p>
                <p className="text-xs">PNG, JPG up to ~10MB</p>
              </div>
            </button>
          )}
        </div>

        {/* fields */}
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Title</label>
            <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Wood-fired margherita…" required />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <textarea className={field} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What makes it special?" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Category</label>
            <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
              {UPLOAD_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Tags</label>
            <input className={field} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="pizza, italian, date-night" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Location</label>
            <input className={field} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Brooklyn, NY" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Price ($)</label>
              <input className={field} type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="24" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Discount (%)</label>
              <input className={field} type="number" min="0" max="90" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="20" />
            </div>
          </div>
          <Button type="submit" className="w-full rounded-full" disabled={submitting || uploading}>
            {submitting ? <Loader2 className="size-4 animate-spin" /> : "Publish pin"}
          </Button>
        </div>
      </form>
    </Layout>
  );
}
