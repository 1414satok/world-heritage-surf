export type Fit = "cover" | "contain";
/** 縦画面いっぱいに切り取ってよいか。横長すぎる、細長すぎる、粗い写真は全体を見せる。 */
export const autoFit = (w: number, h: number): Fit => (w / h > 1.6 || w / h < 0.4 || h < 1000 ? "contain" : "cover");
