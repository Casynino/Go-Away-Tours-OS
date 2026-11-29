// One team member: portrait (or a drawn initials panel when there is no photo), name, role and a short bio.
// A compact side-by-side row on phones, a portrait card from sm up.
import type { TeamMemberData } from '@/lib/catalog';
import { Photo } from '@/components/media/Photo';

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  return [first, last]
    .map((word) => (word ? Array.from(word)[0] : ''))
    .join('')
    .toLocaleUpperCase();
}

type Props = { member: TeamMemberData; photoAlt: string };

export function TeamMemberCard({ member, photoAlt }: Props) {
  return (
    <article className="group/member flex items-start gap-4 sm:block">
      <div className="relative isolate aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-[16px] bg-forest sm:w-full sm:rounded-card sm:shadow-card">
        {member.photoUrl ? (
          <Photo
            src={member.photoUrl}
            alt={photoAlt}
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 6rem"
            className="object-top transition-transform duration-700 ease-out-soft group-hover/member:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <div aria-hidden className="contour-lines-light absolute inset-0 grid place-items-center">
            <span className="font-display text-[2rem] leading-none text-paper/90 sm:text-[clamp(3.5rem,7vw,5.5rem)]">{initials(member.name)}</span>
          </div>
        )}
      </div>
      <div className="min-w-0 sm:mt-4">
        <h3 className="text-[1.3rem] leading-tight text-ink sm:text-[1.6rem]">{member.name}</h3>
        <p className="mt-1 text-[0.9rem] font-semibold text-teal sm:text-[0.95rem]">{member.roleTitle}</p>
        {member.bio && <p className="mt-2 text-[0.97rem] leading-relaxed text-ink/75 sm:mt-2.5 sm:text-base">{member.bio}</p>}
      </div>
    </article>
  );
}
