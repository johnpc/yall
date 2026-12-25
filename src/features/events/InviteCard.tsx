import type { ReactNode } from 'react';
import { ThemeArt } from '../../components/ThemeArt';
import { themeFor } from '../../../shared/themes';
import './InviteCard.css';

interface InviteCardProps {
  theme: string;
  title: string;
  when: string;
  children?: ReactNode;
}

/** An event in its own colours, as guests will see it. */
export function InviteCard({ theme, title, when, children }: InviteCardProps) {
  const { bg, ink } = themeFor(theme);
  return (
    <article className="invite-card" style={{ background: bg, color: ink }}>
      <ThemeArt theme={theme} />
      <div className="invite-card-text">
        <h2>{title}</h2>
        <p>{when}</p>
        {children}
      </div>
    </article>
  );
}
