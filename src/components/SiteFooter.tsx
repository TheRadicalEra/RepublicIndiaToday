import { Link } from "@/i18n/navigation";
import { SITE_NAME } from "@/lib/env";
import { SOCIAL_LINKS } from "@/lib/social";
import { FacebookIcon, InstagramIcon, XIcon, YouTubeIcon } from "./Icons";
import { Logo } from "./Logo";

const SOCIALS = [
  { name: "Facebook", href: SOCIAL_LINKS.facebook, Icon: FacebookIcon, hover: "hover:bg-[#1877f2]" },
  { name: "Instagram", href: SOCIAL_LINKS.instagram, Icon: InstagramIcon, hover: "hover:bg-[#d62976]" },
  { name: "YouTube", href: SOCIAL_LINKS.youtube, Icon: YouTubeIcon, hover: "hover:bg-[#ff0000]" },
  { name: "X", href: SOCIAL_LINKS.x, Icon: XIcon, hover: "hover:bg-black" },
];

type Labels = { followUs: string; about: string; contact: string; becomeReporter: string; team: string };

export function SiteFooter({ labels }: { labels: Labels }) {
  return (
    <footer className="mt-6 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 py-8 text-center md:flex-row md:justify-between md:text-left">
        <div className="flex flex-col items-center gap-3 md:items-start">
          <Link href="/"><Logo /></Link>
          <nav className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-muted">
            <Link className="hover:text-brand" href="/p/about">{labels.about}</Link>
            <Link className="hover:text-brand" href="/p/contact">{labels.contact}</Link>
            <Link className="hover:text-brand" href="/team">{labels.team}</Link>
            <Link className="hover:text-brand" href="/register">{labels.becomeReporter}</Link>
          </nav>
        </div>
        <div className="flex flex-col items-center gap-2 md:items-end">
          <p className="text-sm font-semibold text-ink">{labels.followUs}</p>
          <ul className="flex gap-2.5">
            {SOCIALS.map(({ name, href, Icon, hover }) => (
              <li key={name}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={name} title={name}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink transition hover:border-transparent hover:text-white ${hover}`}>
                  <Icon />
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">© {new Date().getFullYear()} {SITE_NAME}</p>
        </div>
      </div>
    </footer>
  );
}
