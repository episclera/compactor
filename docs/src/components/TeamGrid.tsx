import type { ReactNode } from 'react';
import styles from './TeamGrid.module.css';

type Member = {
  name: string;
  role: string;
  bio: string;
  initials: string;
  links: { label: string; href: string }[];
};

// Data-driven so contributors can be appended later.
const team: Member[] = [
  {
    name: 'Gheorghe Gherciu',
    role: 'Creator & Lead Engineer',
    bio: 'Designed and built Compactor — the compression engine, the self-describing format, the CLI and these docs.',
    initials: 'GG',
    links: [{ label: 'GitHub', href: 'https://github.com/episclera' }],
  },
];

/** The member cards, centred in their container however many there are. */
export function TeamGrid(): ReactNode {
  return (
    <div className={styles.grid}>
      {team.map((m) => (
        <div key={m.name} className={styles.card}>
          <div className={styles.avatar} aria-hidden>
            {m.initials}
          </div>
          <div className={styles.name}>{m.name}</div>
          <div className={styles.role}>{m.role}</div>
          <p className={styles.bio}>{m.bio}</p>
          <div className={styles.links}>
            {m.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
