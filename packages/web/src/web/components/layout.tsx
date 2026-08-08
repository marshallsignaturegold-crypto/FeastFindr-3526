import { Nav } from "./nav";

export function Layout({
  children,
  showCategories = false,
  wide = false,
}: {
  children: React.ReactNode;
  showCategories?: boolean;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen bg-background">
      <Nav showCategories={showCategories} />
      <main className={wide ? "mx-auto max-w-[1600px] px-4 py-6 sm:px-6" : "mx-auto max-w-5xl px-4 py-6 sm:px-6"}>
        {children}
      </main>
    </div>
  );
}
