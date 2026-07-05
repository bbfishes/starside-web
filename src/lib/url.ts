/** 內部連結加上 base 前綴。傳入以 / 開頭的路徑，例：url('/tours/') */
export function url(p: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${p}`;
}
