import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="rounded-2xl border border-[#4A3728]/18 bg-[#FAF6F0] p-8 sm:p-12">
        <p className="text-xs font-semibold tracking-wider text-[#A44A3F]">
          404 • Page Not Found
        </p>
        <h1 className="mt-3 font-serif text-4xl font-semibold text-[#4A3728] sm:text-5xl">
          This page could not be found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#2A2A2A]/80 sm:text-base">
          The page may have moved or the address may be incorrect. Explore our
          menu, dining spaces, or family accommodation in Tehatta instead.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#A44A3F] px-5 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
          >
            Return to Home
          </Link>
          <Link
            href="/menu"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#4A3728]/30 px-5 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
          >
            Browse Menu
          </Link>
        </div>
      </div>
    </section>
  );
}
