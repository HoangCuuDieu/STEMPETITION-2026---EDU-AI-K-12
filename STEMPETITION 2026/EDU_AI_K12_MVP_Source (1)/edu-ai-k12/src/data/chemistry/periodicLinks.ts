import catalog from './periodicCatalog.json';
import type { InternalModelLink } from '../../types/assistant';

export const PERIODIC_CATALOG = catalog;
export const periodicId = (z: number) => `element-${String(z).padStart(3, '0')}`;
const legacyAtoms: Record<number, number> = {1:1,2:8,3:8,4:7,5:9,6:17,7:35,8:53,9:15,10:16,11:2,12:10,13:18,14:6,15:6,16:11,17:12,18:13,19:26,20:29};

export function periodicElementId(id?: string): string | undefined {
  if (!id) return undefined;
  if (catalog.some(e => e.id === id)) return id;
  const match = /^chem-(\d{3})$/.exec(id);
  const z = match ? legacyAtoms[Number(match[1])] : undefined;
  return z ? periodicId(z) : undefined;
}

// Preserve historical chat text/chemistry calculations, but don't advertise a removed
// molecule/crystal as an available model. Old compound links lead to the table.
export function currentLabLink(link: InternalModelLink): InternalModelLink {
  if (link.domain !== 'chemistry') return link;
  const id = periodicElementId(link.id);
  const element = catalog.find(e => e.id === id);
  return element
    ? { domain: 'chemistry', id: element.id, label: `Nguyên tử ${element.symbol} · ${element.name}` }
    : { domain: 'chemistry', id: 'periodic-table', label: 'Bảng tuần hoàn nguyên tố' };
}

export function currentLabLinks(links: InternalModelLink[]) {
  return [...new Map(links.map(link => {
    const mapped = currentLabLink(link);
    return [mapped.id, mapped] as const;
  })).values()];
}
