/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FilterSettings } from "../models/ImageModel";

export class CameraController {
  private stream: MediaStream | null = null;

  async startCamera(videoElement: HTMLVideoElement): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      videoElement.srcObject = this.stream;
      await videoElement.play();
    } catch (error) {
      console.error("Error accessing camera:", error);
      throw error;
    }
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  }

  captureImage(videoElement: HTMLVideoElement, filters: FilterSettings): string {
    const canvas = document.createElement("canvas");
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    const ctx = canvas.getContext("2d");

    if (!ctx) throw new Error("Could not get canvas context");

    // Apply filters to canvas context if needed, or just draw and apply CSS filters later
    // For high quality, we apply them here
    ctx.filter = this.getFilterString(filters);
    ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/jpeg", 0.95);
  }

  getFilterString(filters: FilterSettings): string {
    return `
      brightness(${filters.brightness}%)
      contrast(${filters.contrast}%)
      saturate(${filters.saturation}%)
      blur(${filters.blur}px)
      sepia(${filters.sepia}%)
      grayscale(${filters.grayscale}%)
    `.trim();
  }
}
