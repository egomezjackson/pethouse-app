import Image from "next/image";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-brand px-4 py-8">
      <div className="mx-auto max-w-sm">
        <Image src="/logo.png" alt="Pet House app" width={180} height={180} className="mx-auto rounded-[2rem]" priority />
        <div className="card mt-6">
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mb-4 mt-1 text-navy/70">{subtitle}</p>}
          {children}
        </div>
      </div>
    </main>
  );
}
