import type { ReactNode } from 'react';
import { ThemeArt } from '../../components/ThemeArt';
import { themeFor } from '../../../shared/themes';
import './InviteCard.css';

interface InviteCardProps {
  theme: string;
  /** A banner the muse drew, as a URL; the drawn theme art otherwise. */
  banner?: string;
  title: string;
  when: string;
  /** The line above the title, as on the invite: how soon it is, or why it's closed. */
  badge?: string;
  /** Drawn quietly: a canceled event among the coming ones. */
  muted?: boolean;
  children?: ReactNode;
}

/** An event in its own colours, as guests will see it. */
export function InviteCard({
  theme,
  banner,
  title,
  when,
  badge,
  muted,
  children,
}: InviteCardProps) {
  const { bg, ink } = themeFor(theme);
  return (
    <article
      className={muted ? 'invite-card invite-card-muted' : 'invite-card'}
      style={{ background: bg, color: ink }}
    >
      {banner ? (
        <img className="invite-card-banner" src={banner} alt="" />
      ) : (
        <ThemeArt theme={theme} />
      )}
      <div className="invite-card-text">
        {badge && <p className="invite-card-badge">{badge}</p>}
        <h2>{title}</h2>
        <p>{when}</p>
        {children}
      </div>
    </article>
  );
}
