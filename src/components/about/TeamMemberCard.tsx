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
    <article className="group/member flex gap-4 sm:block">
      <div className="relative isolate aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-[14px] bg-deep sm:w-full">
        {member.photoUrl ? (
          <Photo
            src={member.photoUrl}
            alt={photoAlt}
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 7rem"
            className="object-top transition-transform duration-700 ease-out-soft group-hover/member:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <div aria-hidden className="contour-lines-light absolute inset-0 grid place-items-center">
            <span className="font-display text-[2.25rem] leading-none text-paper/90 sm:text-[clamp(3.5rem,7vw,5.5rem)]">
              {initials(member.name)}
            </span>
            <span className="absolute bottom-4 left-4 h-px w-8 bg-sun sm:bottom-6 sm:left-6 sm:w-12" />
          </div>
        )}
      </div>
      <div className="min-w-0 sm:mt-5">
        <h3 className="text-[1.45rem] leading-tight text-ink sm:text-[1.7rem]">{member.name}</h3>
        <p className="mt-1 text-[0.95rem] font-semibold text-teal">{member.roleTitle}</p>
        {member.bio && <p className="mt-2.5 leading-relaxed text-ink/75 sm:mt-3">{member.bio}</p>}
      </div>
    </article>
  );
}
