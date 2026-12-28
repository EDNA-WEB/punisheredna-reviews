// Logo KRÁLFILMU. Na bielom pozadí tmavá fialová, na tmavom svetlejšia (kvôli kontrastu).
export default function Brand({ tone = 'paper' }: { tone?: 'paper' | 'night' }) {
  const accent = tone === 'paper' ? '#6236d5' : '#8b6cff';
  return (
    <span style={{color:tone==='paper'?'#171524':'#fff'}} className={`kf-brand kf-brand-${tone}`}>
      <svg aria-hidden="true" width="38" height="32" viewBox="0 0 38 32" fill={accent}>
        <path fillRule="evenodd" d="M1 4l10 7L19 0l8 11 10-7-5 20H6zm15 6v11l9-5.5zM7 27h24l-1 4H8z"/>
      </svg>
      <span>KRÁL<span style={{ color: accent }}>FILMU</span></span>
    </span>
  );
}
