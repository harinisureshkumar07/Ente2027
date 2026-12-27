import { getFontEmbedCSS, toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";
import {
  DIARY_MODULES,
  TOTAL_ACTIVE_PAGES,
  type ModuleId,
} from "@/src/lib/diary-modules";

export type PdfExportMode = "section" | "full";

export interface PdfExportPlan {
  mode: PdfExportMode;
  moduleId?: ModuleId;
  pages: number[];
  filename: string;
  preparingLabel: string;
}

export interface OverflowTextEntry {
  label: string;
  text: string;
}

export const SECTION_DOWNLOAD_BUTTON_LABELS: Record<ModuleId, string> = {
  "before-the-year-begins": "Download Before the Year Begins",
  "month-by-month": "Download Month by Month",
  "my-unfiltered-mind": "Download My Unfiltered Mind",
  "my-little-universe": "Download My Little Universe",
  "the-year-i-lived": "Download The Year I Lived",
};

const SECTION_FILENAMES: Record<ModuleId, string> = {
  "before-the-year-begins": "Ente-2027-Before-the-Year-Begins.pdf",
  "month-by-month": "Ente-2027-Month-by-Month.pdf",
  "my-unfiltered-mind": "Ente-2027-My-Unfiltered-Mind.pdf",
  "my-little-universe": "Ente-2027-My-Little-Universe.pdf",
  "the-year-i-lived": "Ente-2027-The-Year-I-Lived.pdf",
};

export function getPdfExportPlan(
  mode: PdfExportMode,
  moduleId?: ModuleId
): PdfExportPlan {
  if (mode === "full") {
    const pages = Array.from({ length: TOTAL_ACTIVE_PAGES }, (_, i) => i + 1);
    return {
      mode: "full",
      pages,
      filename: "My-Ente-2027-Complete-Diary.pdf",
      preparingLabel: "Preparing your complete diary...",
    };
  }

  const mod =
    DIARY_MODULES.find((m) => m.id === moduleId) ?? DIARY_MODULES[0];

  // Section-wise exports include all content spreads of the selected section
  // (excluding single front/back book covers, which belong to full-diary export).
  const start = mod.id === "before-the-year-begins" ? 2 : mod.pageStart;
  const end =
    mod.id === "the-year-i-lived"
      ? Math.min(mod.pageEnd, TOTAL_ACTIVE_PAGES - 1)
      : mod.pageEnd;

  const pages: number[] = [];
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  return {
    mode: "section",
    moduleId: mod.id,
    pages,
    filename: SECTION_FILENAMES[mod.id],
    preparingLabel: "Preparing your section...",
  };
}

async function fetchAsDataUrl(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(url, {
      mode: "cors",
      credentials: "omit",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function resolveFontEmbedCssSafe(
  node: HTMLElement
): Promise<string> {
  try {
    const css = await Promise.race([
      getFontEmbedCSS(node, { preferredFontFormat: "woff2" }),
      new Promise<string>((resolve) =>
        window.setTimeout(() => resolve(""), 3000)
      ),
    ]);
    return css;
  } catch {
    return "";
  }
}

export async function prepareImagesAndFontsForExport(
  rootEl: HTMLElement
): Promise<void> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const imgs = Array.from(rootEl.querySelectorAll("img"));
  await Promise.all(
    imgs.map(async (img) => {
      img.setAttribute("loading", "eager");
      const src = img.getAttribute("src") ?? "";
      if (!src) return;

      // Convert remote/signed URLs (Supabase Storage, etc.) to inline data URLs
      // so html-to-image never hits cross-origin canvas tainting.
      if (src.startsWith("http://") || src.startsWith("https://")) {
        const isSameOrigin =
          typeof window !== "undefined" &&
          src.startsWith(window.location.origin);
        if (!isSameOrigin) {
          const dataUrl = await fetchAsDataUrl(src);
          if (dataUrl) {
            img.setAttribute("src", dataUrl);
          }
        }
      }

      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
          window.setTimeout(done, 4000);
        });
      }

      if (typeof img.decode === "function") {
        await img.decode().catch(() => undefined);
      }
    })
  );
}

export function sanitizeExportDom(rootEl: HTMLElement): OverflowTextEntry[] {
  const overflowEntries: OverflowTextEntry[] = [];

  // Hide file inputs & interactive-only elements
  rootEl
    .querySelectorAll('input[type="file"], .no-print')
    .forEach((el) => el.remove());

  // Hide interactive photo/song buttons (Remove, Replace, Add, Clear) in export
  rootEl.querySelectorAll("button").forEach((btn) => {
    const label = (
      btn.getAttribute("aria-label") ||
      btn.textContent ||
      ""
    ).trim();
    const isInteractiveOverlay =
      /^(remove|replace|clear|add|delete|\+|×)$/i.test(label) ||
      label.toLowerCase().includes("upload") ||
      label.toLowerCase().includes("remove photo") ||
      label.toLowerCase().includes("add song") ||
      label.toLowerCase().includes("click to open") ||
      label.toLowerCase().includes("click to turn");

    if (isInteractiveOverlay) {
      (btn as HTMLElement).style.display = "none";
    }
  });

  // Replace <textarea> with static styled <div> preserving exact text & layout
  const textareas = Array.from(rootEl.querySelectorAll("textarea"));
  for (const ta of textareas) {
    const value = ta.value ?? "";
    const computed = window.getComputedStyle(ta);

    if (value.trim().length > 0 && ta.scrollHeight > ta.clientHeight + 8) {
      overflowEntries.push({
        label:
          ta.getAttribute("aria-label") ||
          ta.getAttribute("placeholder") ||
          "Diary Note",
        text: value,
      });
    }

    const div = document.createElement("div");
    div.className = ta.className;
    div.style.cssText = ta.style.cssText;
    div.style.width = computed.width;
    div.style.height = computed.height;
    div.style.minHeight = computed.minHeight;
    div.style.fontFamily = computed.fontFamily;
    div.style.fontSize = computed.fontSize;
    div.style.fontWeight = computed.fontWeight;
    div.style.lineHeight = computed.lineHeight;
    div.style.letterSpacing = computed.letterSpacing;
    div.style.color = computed.color;
    div.style.textAlign = computed.textAlign;
    div.style.padding = computed.padding;
    div.style.whiteSpace = "pre-wrap";
    div.style.wordBreak = "break-word";
    div.style.overflow = "hidden";
    div.style.background = "transparent";
    div.style.border = "none";
    div.style.outline = "none";
    // Never render placeholder text as actual user content
    div.textContent = value;

    ta.replaceWith(div);
  }

  // Replace <input> with static styled <div>
  const inputs = Array.from(rootEl.querySelectorAll("input"));
  for (const inp of inputs) {
    if (inp.type === "file" || inp.type === "hidden") {
      inp.remove();
      continue;
    }
    const value = inp.value ?? "";
    const computed = window.getComputedStyle(inp);

    const div = document.createElement("div");
    div.className = inp.className;
    div.style.cssText = inp.style.cssText;
    div.style.width = computed.width;
    div.style.height = computed.height;
    div.style.fontFamily = computed.fontFamily;
    div.style.fontSize = computed.fontSize;
    div.style.fontWeight = computed.fontWeight;
    div.style.lineHeight = computed.lineHeight;
    div.style.color = computed.color;
    div.style.textAlign = computed.textAlign;
    div.style.padding = computed.padding;
    div.style.display = "flex";
    div.style.alignItems = "center";
    div.style.overflow = "hidden";
    div.style.whiteSpace = "nowrap";
    div.style.background = "transparent";
    div.style.border = "none";
    div.style.outline = "none";
    div.textContent = value;

    inp.replaceWith(div);
  }

  return overflowEntries;
}

export async function captureNodeAsJpeg(
  node: HTMLElement,
  width: number,
  height: number,
  cachedFontEmbedCss = ""
): Promise<string> {
  const capturePromise = toJpeg(node, {
    width,
    height,
    pixelRatio: 1.5,
    quality: 0.9,
    cacheBust: false,
    skipAutoScale: true,
    skipFonts: cachedFontEmbedCss.length === 0,
    fontEmbedCSS: cachedFontEmbedCss || undefined,
    style: {
      margin: "0",
      transform: "none",
      opacity: "1",
    },
  });

  const timeoutPromise = new Promise<never>((_, reject) => {
    window.setTimeout(
      () => reject(new Error("Page capture timed out. Please try again.")),
      15000
    );
  });

  return Promise.race([capturePromise, timeoutPromise]);
}

export function createPdfDocument(
  initialWidth: number,
  initialHeight: number
): jsPDF {
  return new jsPDF({
    orientation: initialWidth >= initialHeight ? "landscape" : "portrait",
    unit: "px",
    format: [initialWidth, initialHeight],
    hotfixes: ["px_scaling"],
    compress: true,
  });
}

export function appendImagePageToPdf(
  pdf: jsPDF,
  dataUrl: string,
  width: number,
  height: number,
  isFirstPage: boolean
): void {
  if (!isFirstPage) {
    pdf.addPage([width, height], width >= height ? "landscape" : "portrait");
  }
  pdf.addImage(dataUrl, "JPEG", 0, 0, width, height, undefined, "FAST");
}
