// One team member as a small glass card: portrait (or drawn initials when there is no photo), name, role and a
// short bio. A compact side-by-side row on phones, a portrait card from sm up.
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
    <article className="glass group/member flex h-full items-start gap-3.5 overflow-hidden p-2.5 sm:block sm:p-0">
      <div className="relative isolate aspect-[4/5] w-[5.5rem] shrink-0 overflow-hidden rounded-[10px] bg-forest sm:aspect-[5/4] sm:w-full sm:rounded-none">
        {member.photoUrl ? (
          <Photo
            src={member.photoUrl}
            alt={photoAlt}
            fill
            sizes="(min-width: 1280px) 22vw, (min-width: 640px) 46vw, 6rem"
            className="object-cover object-top transition-transform duration-700 group-hover/member:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <div aria-hidden className="absolute inset-0 grid place-items-center">
            <span className="font-display text-[1.75rem] leading-none text-paper/90 sm:text-[2.75rem]">{initials(member.name)}</span>
          </div>
        )}
      </div>
      <div className="min-w-0 py-1 pr-1 sm:px-4 sm:pb-4 sm:pt-3.5">
        <h3 className="font-display text-[1.125rem] leading-tight text-paper">{member.name}</h3>
        <p className="mt-1 text-[0.8125rem] font-medium text-sun">{member.roleTitle}</p>
        {member.bio && <p className="mt-2 text-[0.875rem] leading-relaxed text-sand/90">{member.bio}</p>}
      </div>
    </article>
  );
}
