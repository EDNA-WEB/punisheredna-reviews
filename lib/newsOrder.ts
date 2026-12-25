import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

// Novinky sa radia podľa skutočného času zverejnenia: naplánovaný článok
// (publishAt) sa zaradí podľa toho, kedy vyšiel, nie podľa toho, kedy bol
// v editore vytvorený. Prisma nevie radiť podľa COALESCE, preto sa poradie
// určí z ľahkého zoznamu (id + dátumy) a potom sa načítajú len potrebné riadky.
const eff = (r: { createdAt: Date; publishAt: Date | null }) =>
  (r.publishAt && r.publishAt.getTime() <= Date.now() ? r.publishAt : r.createdAt).getTime();

export async function newsIdsByDate(where: Prisma.NewsPostWhereInput, skip = 0, take = 12): Promise<string[]> {
  const all = await prisma.newsPost.findMany({ where, select: { id: true, createdAt: true, publishAt: true } });
  all.sort((a, b) => eff(b) - eff(a));
  return all.slice(skip, skip + take).map((r) => r.id);
}

// Zoradí načítané riadky podľa poradia id.
export function byIds<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const pos = new Map(ids.map((id, i) => [id, i]));
  return [...rows].sort((a, b) => (pos.get(a.id) ?? 0) - (pos.get(b.id) ?? 0));
}
