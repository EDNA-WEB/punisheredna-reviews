// Rezervovaná reklamná plocha (kým nie je pripojená reklamná sieť).
// Jedno miesto pre celý web — sem sa neskôr vloží kód reklamy.
export default function AdBox({ w, h, slot }: { w: number; h: number; slot: string }) {
  return (
    <div className="kf-adb" style={{ width: w }} data-ad-slot={slot}>
      <span>Reklama</span>
      <div style={{ height: h }}>{w} × {h}</div>
    </div>
  );
}
