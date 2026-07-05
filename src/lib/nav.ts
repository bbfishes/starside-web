export const NAV = [
  { label: '星空山城簡介', href: '/about/' },
  { label: '觀星行程', href: '/tours/' },
  { label: '旅遊地圖', href: '/map/' },
  { label: '更多在地', href: '/local/' },
  { label: '天文專文', href: '/blog/' },
  { label: '星空友善商家', href: '/shops/' },
  { label: '預約資訊', href: '/booking/' },
] as const;

export const CONTACT = {
  org: '清境永續發展協會',
  address: '台灣南投縣仁愛鄉',
  tel: '049-2801366',
  mobile: '0979-917817',
  hours: '10:00–17:00',
  facebook: 'https://www.facebook.com/CSDA.SKY',
  instagram: 'https://instagram.com/day.andnight1399',
};

export const FRIEND_LINKS = [
  { label: '台灣星空守護聯盟', href: 'https://www.facebook.com/groups/306940559420086' },
  { label: '全國大學天文社聯盟', href: 'https://www.facebook.com/AstronomyClubUnion/' },
  { label: '技安的星空 (劉志安)', href: 'https://www.facebook.com/giantstar.tw' },
  { label: '王老師科學教育工作室-滬尾天文台', href: 'http://www.isky.tw/' },
  { label: '清境合歡日与夜', href: 'https://www.facebook.com/CSDA.SKY' },
] as { label: string; href: string }[];
