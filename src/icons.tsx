import type { Category } from "./data";
const PATH = {
  zukan: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  map: "M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  fav: "M12 20s-8-4.800-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.200 12 20 12 20z",
  want: "M6 21V4h11l-2.500 4L17 12H6",
  been: "M5 12.500l4.500 4.500L19 7.500",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  today: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  surf: "M7 3h10v18H7zM3 7v10M21 7v10",
  filter: "M4 7h16M7 12h10M10 17h4",
  close: "M6 6l12 12M18 6L6 18",
  search: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20",
};
export type IconName = keyof typeof PATH;
export const Icon = ({ n, fill, size = 24 }: { n: IconName; fill?: boolean; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={fill ? "currentColor" : "none"} stroke="currentColor"
    strokeWidth={n === "been" && fill ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round"><path d={PATH[n]} fill={n === "been" ? "none" : undefined} /></svg>
);
export const CATEGORY_COLOR: Record<Category, string> = { cultural: "#c4501b", natural: "#1f7a4d", mixed: "#6a4fc0" };
export const CATEGORY_SHAPE: Record<Category, string> = { cultural: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", natural: "M12 2.500L22 20.500H2z", mixed: "M12 1.500L22.500 12 12 22.500 1.500 12z" };
export const Shape = ({ k }: { k: Category }) => (
  <svg className="shape" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d={CATEGORY_SHAPE[k]} fill={CATEGORY_COLOR[k]} stroke="#fff" strokeWidth="2" /></svg>
);
