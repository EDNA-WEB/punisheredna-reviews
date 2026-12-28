import { fmtX, type ReturnStatus } from '@/lib/kfReturn';

// Štvordielny ukazovateľ návratnosti (strata / rozpočet / zisk / megahit).
export default function ReturnMeter({ r, compact = false,en=false }: { en?:boolean;r: ReturnStatus; compact?: boolean }) {
  return (
    <div className={`kf-ret kf-ret-${r.tone}${compact ? ' sm' : ''}`}>
      <div className="kf-ret-top">
        <b>{en?fmtX(r.x).replace(',','.'):fmtX(r.x)}</b>
        <span>{en?['','Below budget','Budget covered','Profitable','Blockbuster'][r.seg]:r.label}</span>
      </div>
      <div className="kf-ret-bar" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => <i key={i} className={i <= r.seg ? 'on' : ''} />)}
      </div>
    </div>
  );
}
