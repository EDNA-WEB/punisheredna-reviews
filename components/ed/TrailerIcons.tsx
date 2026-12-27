import styles from './Trailers.module.css';

export function PlayIcon() {
  return <span aria-hidden="true" className={styles.playIcon}>
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
      <path d="M6.5 5.2c0-1.6 1.75-2.56 3.1-1.73l11 6.8a2.03 2.03 0 0 1 0 3.46l-11 6.8c-1.35.83-3.1-.13-3.1-1.73Z"/>
    </svg>
  </span>;
}

export function Chevron({back=false}:{back?:boolean}) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d={back ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>;
}
