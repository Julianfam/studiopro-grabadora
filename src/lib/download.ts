import { toast } from "sonner";

export type SaveResult = "download" | "share" | "open" | "failed";

function toWavFile(blob: Blob, filename: string): File {
  const type =
    blob.type && blob.type !== "application/octet-stream"
      ? blob.type
      : "audio/wav";
  return new File([blob], filename, {
    type,
    lastModified: Date.now(),
  });
}

/**
 * Mobile / in-app (grok.me, iOS) first: Web Share with File.
 * Desktop: anchor download. Fallbacks: open blob tab, data URL.
 */
export async function saveAudioSmart(
  blob: Blob,
  filename: string,
): Promise<SaveResult> {
  const file = toWavFile(blob, filename);

  // Prefer share on touch devices and in-app browsers — download attribute
  // is often ignored inside grok.me / WebViews.
  if (prefersShareFirst() && (await canShareFile(file))) {
    const shared = await tryWebShare(file);
    if (shared === "ok") {
      toast.success("Menú de compartir abierto", {
        description: "Elige Guardar en Archivos o Descargar",
      });
      return "share";
    }
    if (shared === "abort") {
      // User cancelled — offer classic download as backup
      if (tryAnchorDownload(file, filename)) {
        toast.message("También puedes descargar", {
          description: filename,
        });
        return "download";
      }
      return "failed";
    }
  }

  if (tryAnchorDownload(file, filename)) {
    // On touch, also offer share if available (some Androids need both)
    if (prefersShareFirst() && (await canShareFile(file))) {
      toast.success("Descarga iniciada", {
        description: "Si no aparece, usa Compartir desde el sistema",
        action: {
          label: "Compartir",
          onClick: () => {
            void tryWebShare(file);
          },
        },
      });
    } else {
      toast.success("Descarga iniciada", { description: filename });
    }
    return "download";
  }

  if ((await canShareFile(file)) && (await tryWebShare(file)) === "ok") {
    toast.success("Menú de compartir abierto", {
      description: "Elige Guardar en Archivos o Descargar",
    });
    return "share";
  }

  if (tryOpenBlob(file)) {
    toast.message("Audio abierto en pestaña", {
      description: "Mantén pulsado o usa el menú para guardar el WAV",
    });
    return "open";
  }

  if (await tryDataUrlDownload(file, filename)) {
    toast.success("Descarga iniciada", { description: filename });
    return "download";
  }

  toast.error("No se pudo guardar el audio", {
    description:
      "Abre la app en el navegador del sistema (Safari/Chrome) e inténtalo de nuevo",
  });
  return "failed";
}

export function prefersShareFirst(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const iOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const inApp =
    /Grok|FBAN|FBAV|Instagram|Line|Twitter|WebView|wv\)/i.test(ua);
  const androidTouch = navigator.maxTouchPoints > 0 && /Android/i.test(ua);
  return iOS || inApp || androidTouch;
}

async function canShareFile(file: File): Promise<boolean> {
  try {
    if (typeof navigator === "undefined" || !navigator.share) return false;
    if (typeof navigator.canShare === "function") {
      return navigator.canShare({ files: [file] });
    }
    return true;
  } catch {
    return false;
  }
}

async function tryWebShare(
  file: File,
): Promise<"ok" | "abort" | "fail"> {
  try {
    await navigator.share({
      files: [file],
      title: file.name,
      text: "Audio de StudioPro",
    });
    return "ok";
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return "abort";
    return "fail";
  }
}

function tryAnchorDownload(file: File, filename: string): boolean {
  try {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    a.target = "_self";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 60_000);
    return true;
  } catch {
    return false;
  }
}

function tryOpenBlob(file: File): boolean {
  try {
    const url = URL.createObjectURL(file);
    const w = window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
    return !!w;
  } catch {
    return false;
  }
}

async function tryDataUrlDownload(
  file: File,
  filename: string,
): Promise<boolean> {
  try {
    if (file.size > 8 * 1024 * 1024) return false;
    const dataUrl = await blobToDataUrl(file);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
