import { ImageFormatId } from '../../../core/models/preferences.model';

export interface ImageFormat {
  id: ImageFormatId;
  label: string;
  description: string;
  width: number;
  /** Altura fixa, ou 'auto' para formato livre (altura adaptada ao texto). */
  height: number | 'auto';
}

export const IMAGE_FORMATS: readonly ImageFormat[] = [
  { id: 'feed', label: 'Feed', description: 'Instagram · 1080 × 1350', width: 1080, height: 1350 },
  {
    id: 'story',
    label: 'Stories',
    description: 'Stories e Status · 1080 × 1920',
    width: 1080,
    height: 1920,
  },
  { id: 'square', label: 'Quadrado', description: '1080 × 1080', width: 1080, height: 1080 },
  {
    id: 'free',
    label: 'Livre',
    description: 'Altura adaptada ao trecho',
    width: 1080,
    height: 'auto',
  },
];

/** Limites do formato livre. */
export const FREE_MIN_HEIGHT = 810;
export const FREE_MAX_HEIGHT = 2400;

export function formatById(id: string): ImageFormat {
  return IMAGE_FORMATS.find((f) => f.id === id) ?? IMAGE_FORMATS[0];
}
