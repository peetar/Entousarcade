import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center">
      <div className="text-4xl">🕹️</div>
      <h1 className="mt-3 text-2xl font-black text-white">Page Not Found</h1>
      <p className="mt-1 text-sm text-slate-400">
        Head back to Entous Arcade to pick a Practice deck and game!
      </p>
      <Link
        href="/"
        className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500"
      >
        Return to Arcade Hub
      </Link>
    </div>
  );
}
