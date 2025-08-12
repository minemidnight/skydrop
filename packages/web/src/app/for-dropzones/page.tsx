export default function ForDropzonesPage() {
  return (
    <div className="container mx-auto max-w-6xl px-4 py-10">
      <section className="relative isolate overflow-hidden rounded-xl bg-gradient-to-br from-amber-50 to-orange-100 p-6 ring-1 ring-inset ring-amber-100 mb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900">
              Grow your dropzone with SkyDrop
            </h1>
            <p className="text-sm text-zinc-700 max-w-2xl">
              Reach thousands of jumpers planning their next trip. Claim your
              page, update pricing and facilities, and showcase your events.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/submit"
              className="inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              aria-label="Submit or claim your dropzone"
            >
              Submit or Claim Listing
            </a>
            <a
              href="mailto:hello@skydrop.directory?subject=Partner%20with%20SkyDrop"
              className="inline-flex items-center justify-center rounded-md border border-blue-200 bg-white px-4 py-2 text-sm font-medium text-blue-700 shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              aria-label="Contact the SkyDrop team to partner"
            >
              Partner with Us
            </a>
          </div>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-6 mb-10">
        {[
          {
            title: 'Keep info up to date',
            desc: 'Edit pricing, aircraft, facilities and contact details anytime so jumpers always see accurate info.',
          },
          {
            title: 'Feature your events',
            desc: 'Promote boogies, courses and competitions directly on your page and in our calendar.',
          },
          {
            title: 'Boost visibility',
            desc: 'Get discovered through advanced filtering, location search and curated collections.',
          },
        ].map((item, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-zinc-200/80 bg-white p-5 shadow-sm"
          >
            <h3 className="font-semibold text-zinc-900 mb-1">{item.title}</h3>
            <p className="text-sm text-zinc-600">{item.desc}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-zinc-200/80 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900 mb-2">
          How it works
        </h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-zinc-700">
          <li>Submit or claim your dropzone using the button above</li>
          <li>Our team verifies ownership and details within 24–48 hours</li>
          <li>Get access to update your listing and feature events</li>
        </ol>
        <p className="text-xs text-zinc-500 mt-4">
          Have questions? Email us at{' '}
          <a className="underline" href="mailto:hello@skydrop.directory">
            hello@skydrop.directory
          </a>
          .
        </p>
      </section>
    </div>
  );
}
