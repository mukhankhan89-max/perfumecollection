export interface AnimationProduct {
  id: string;
  name: string;
  src: string;
  tint: [number, number, number];
}

export const HERO_ANIMATION_PRODUCTS: AnimationProduct[] = [
  {
    id: 'plum-diamond',
    name: 'Mystique Prune',
    src: '/assets/aistudio/bottle_cutout_1.webp',
    tint: [200, 75, 155],
  },
  {
    id: 'ruby-medallion',
    name: 'Rouge Impérial',
    src: '/assets/aistudio/bottle_cutout_2.webp',
    tint: [225, 45, 55],
  },
  {
    id: 'ambre-nocturne',
    name: 'Ambre Nocturne',
    src: '/assets/aistudio/bottle_cutout_3.webp',
    tint: [215, 135, 60],
  },
  {
    id: 'oud-celeste',
    name: 'Oud Céleste',
    src: '/assets/aistudio/bottle_cutout_4.webp',
    tint: [65, 145, 245],
  },
  {
    id: 'aurum-amber',
    name: 'Aurum Noir',
    src: '/assets/aistudio/bottle_cutout_5.webp',
    tint: [240, 175, 65],
  },
  {
    id: 'crystal-blanc',
    name: 'Étoile Dorée',
    src: '/assets/aistudio/bottle_cutout_6.webp',
    tint: [245, 235, 215],
  },
];
