import type { ReactNode } from 'react';
import styles from './Swatch.module.css';

/** A colour chip with its name, hex value and role — for the brandbook. */
export function Swatch({
  name,
  hex,
  role,
}: {
  name: string;
  hex: string;
  role: string;
}): ReactNode {
  return (
    <div className={styles.swatch}>
      <span className={styles.chip} style={{ background: hex }} aria-hidden />
      <div>
        <div className={styles.name}>{name}</div>
        <code>{hex}</code>
        <div className={styles.role}>{role}</div>
      </div>
    </div>
  );
}

export function SwatchGrid({ children }: { children: ReactNode }): ReactNode {
  return <div className={styles.grid}>{children}</div>;
}
