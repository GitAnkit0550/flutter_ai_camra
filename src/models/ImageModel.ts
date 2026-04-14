/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface FilterSettings {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  sharpen: number;
  sepia: number;
  grayscale: number;
}

export const DEFAULT_FILTERS: FilterSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  sharpen: 0,
  sepia: 0,
  grayscale: 0,
};

export interface CapturedImage {
  id: string;
  url: string;
  timestamp: number;
  filters: FilterSettings;
  isEnhanced: boolean;
  enhancementPrompt?: string;
}

export class ImageModel {
  private images: CapturedImage[] = [];
  private currentFilters: FilterSettings = { ...DEFAULT_FILTERS };

  getImages() {
    return [...this.images];
  }

  addImage(image: CapturedImage) {
    this.images.unshift(image);
  }

  updateImage(id: string, updates: Partial<CapturedImage>) {
    const index = this.images.findIndex(img => img.id === id);
    if (index !== -1) {
      this.images[index] = { ...this.images[index], ...updates };
    }
  }

  getFilters() {
    return { ...this.currentFilters };
  }

  setFilters(filters: Partial<FilterSettings>) {
    this.currentFilters = { ...this.currentFilters, ...filters };
  }

  resetFilters() {
    this.currentFilters = { ...DEFAULT_FILTERS };
  }
}
