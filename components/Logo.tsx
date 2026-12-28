import Brand from './ed/Brand';

export default function Logo({ className = 'h-10 w-auto' }: { className?: string }) {
  const night = className.includes('text-white');
  return (
    <span className={`inline-flex items-center text-ink ${className}`} role="img" aria-label="KrálFilmu.cz">
      <Brand tone={night ? 'night' : 'paper'} />
    </span>
  );
}
