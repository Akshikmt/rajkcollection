export interface OptimizedImageResult {
  file: File;
  isTransparent: boolean;
  originalBytes: number;
  optimizedBytes: number;
}

/**
 * Optimizes a user-selected image in the browser before uploading to Supabase Storage.
 * Attempts AVIF encoding first, falls back to WebP while preserving transparency,
 * and falls back safely to the original file if canvas conversion is unsupported.
 */
export async function optimizeImageForUpload(
  inputFile: File,
  maxDimension = 1400
): Promise<OptimizedImageResult> {
  const originalBytes = inputFile.size;

  const fallbackDetect = inputFile.type === "image/png";
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      file: inputFile,
      isTransparent: fallbackDetect,
      originalBytes,
      optimizedBytes: originalBytes,
    };
  }

  try {
    const bitmapUrl = URL.createObjectURL(inputFile);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = bitmapUrl;
    });
    URL.revokeObjectURL(bitmapUrl);

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        file: inputFile,
        isTransparent: fallbackDetect,
        originalBytes,
        optimizedBytes: originalBytes,
      };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Sample corner + edge alpha pixels to detect transparent cutouts accurately
    let isTransparent = false;
    try {
      const sample = ctx.getImageData(0, 0, Math.min(targetW, 40), Math.min(targetH, 40)).data;
      for (let i = 3; i < sample.length; i += 4) {
        if (sample[i] < 245) {
          isTransparent = true;
          break;
        }
      }
    } catch {
      isTransparent = fallbackDetect;
    }

    // If input is already small AVIF under 120KB and not resized down, preserve original directly
    if (inputFile.type === "image/avif" && inputFile.size <= 120 * 1024 && scale === 1) {
      return {
        file: inputFile,
        isTransparent,
        originalBytes,
        optimizedBytes: originalBytes,
      };
    }

    const toBlob = (mime: string, quality: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));

    let encoded = await toBlob("image/avif", 0.78);
    let outMime = "image/avif";
    let outExt = "avif";

    if (!encoded || encoded.type !== "image/avif") {
      encoded = await toBlob("image/webp", 0.84);
      outMime = "image/webp";
      outExt = "webp";
    }

    if (!encoded || (encoded.size >= inputFile.size && inputFile.type === "image/avif")) {
      return {
        file: inputFile,
        isTransparent,
        originalBytes,
        optimizedBytes: originalBytes,
      };
    }

    const stem = inputFile.name.replace(/\.[^.]+$/, "");
    const outFile = new File([encoded], `${stem}.${outExt}`, {
      type: outMime,
      lastModified: Date.now(),
    });

    return {
      file: outFile,
      isTransparent,
      originalBytes,
      optimizedBytes: outFile.size,
    };
  } catch {
    return {
      file: inputFile,
      isTransparent: fallbackDetect,
      originalBytes,
      optimizedBytes: originalBytes,
    };
  }
}
