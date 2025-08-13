import Link from 'next/link';

export default function PublicProfileCard({
  name,
  bio,
  avatar,
  website,
  social,
}: {
  name: string;
  bio?: string;
  avatar?: string;
  website?: string;
  social?: { twitter?: string; instagram?: string };
}) {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt={name}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-blue-600 font-semibold">
              {name
                .split(' ')
                .map(n => n[0])
                .slice(0, 2)
                .join('')}
            </span>
          )}
        </div>
        <div>
          <div className="font-semibold">{name}</div>
          {bio && <div className="text-xs text-zinc-600">{bio}</div>}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 text-xs text-blue-600">
        {website && (
          <a
            href={website}
            className="underline"
            target="_blank"
            rel="noreferrer"
          >
            Website
          </a>
        )}
        {social?.twitter && (
          <a
            href={`https://twitter.com/${social.twitter}`}
            className="underline"
            target="_blank"
            rel="noreferrer"
          >
            Twitter
          </a>
        )}
        {social?.instagram && (
          <a
            href={`https://instagram.com/${social.instagram}`}
            className="underline"
            target="_blank"
            rel="noreferrer"
          >
            Instagram
          </a>
        )}
      </div>
    </div>
  );
}
