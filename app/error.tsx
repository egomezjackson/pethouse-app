"use client";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md p-6">
      <div className="card text-center">
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-navy/70">{error.message || "Please try again."}</p>
        <button className="btn-sun mt-4" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}
