import { unstable_cache } from 'next/cache';
import { freeTranslate } from '@/lib/freeTranslate';

// Životopisy osobností z TMDb sú často po anglicky — na webe ich ukazujeme po česky.
// Preklad (MyMemory, po vetách do 480 znakov) sa ukladá do cache na 30 dní.
const looksEnglish = (t: string) => /\b(the|and|is an?|was|born|actor|actress|his|her|in the)\b/i.test(t) && !/[ěščřžýáíéůú]/i.test(t.slice(0, 400));

async function translate(bio: string): Promise<string> {
  const text = bio.slice(0, 2400);
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [text];
  const chunks: string[] = [];
  let cur = '';
  for (const s of sentences) {
    if ((cur + s).length > 480 && cur) {
      chunks.push(cur.trim());
      cur = '';
    }
    cur += s;
  }
  if (cur.trim()) chunks.push(cur.trim());
  const out: string[] = [];
  for (const c of chunks.slice(0, 6)) out.push(await freeTranslate(c, 'cs'));
  return out.join(' ');
}

const cached = unstable_cache(async (_key: string, bio: string) => translate(bio), ['bio-cs-v1'], { revalidate: 60 * 60 * 24 * 30 });

export async function bioCs(key: string, bio: string | null | undefined): Promise<string | null> {
  if (!bio) return null;
  if (!looksEnglish(bio)) return bio;
  try {
    return await cached(key, bio);
  } catch {
    return bio;
  }
}
