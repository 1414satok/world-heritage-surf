import type { Data } from "./data";
const DAY = 864e5, KEY = "world-heritage-surf:today";
const num = (d: string) => Date.parse(d + "T00:00:00Z") / DAY;
export const todayJst = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
export const shift = (d: string, n: number) => new Date((num(d) + n) * DAY).toISOString().slice(0, 10);
export const label = (d: string) => new Intl.DateTimeFormat("ja", { timeZone: "UTC", month: "long", day: "numeric", weekday: "long" }).format(num(d) * DAY).replace("日", "日 ");

function shown(): Record<string, number> { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { return {}; } }
/** その日の遺産。予定が組み直されても変わらないよう、この端末で一度出した日の遺産は覚えておく。 */
export function siteOn(d: string, data: Data): number {
  const seen = shown(), old = seen[d];
  if (typeof old === "number" && data.byId.has(old)) return old;
  const { start, order } = data.today, n = num(d) - num(start), id = order[((n % order.length) + order.length) % order.length];
  if (d <= todayJst()) try { localStorage.setItem(KEY, JSON.stringify({ ...seen, [d]: id })); } catch { /* 覚えられなくても予定どおりに出る */ }
  return id;
}
