import { isExternalLink, profile } from "@/lib/profile";

export default function Home() {
  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 dark:bg-black">
      <main className="flex w-full max-w-3xl flex-col gap-12 bg-white px-8 py-24 sm:px-16 dark:bg-black">
        <header className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold tracking-tight">{profile.name}</h1>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            {profile.title}
          </p>
        </header>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">About</h2>
          <p className="leading-8 text-zinc-700 dark:text-zinc-300">
            {profile.bio}
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Skills</h2>
          <ul className="flex flex-wrap gap-2">
            {profile.skills.map((skill) => (
              <li
                key={skill}
                className="rounded-full border border-black/10 px-3 py-1 text-sm dark:border-white/15"
              >
                {skill}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Links</h2>
          <ul className="flex flex-col gap-2">
            {profile.links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="underline underline-offset-4 hover:text-zinc-500"
                  {...(isExternalLink(link.href)
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
