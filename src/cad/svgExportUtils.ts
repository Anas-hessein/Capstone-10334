/**
 * Shared SVG export helpers that inline Google Fonts WOFF2 subsets and external
 * <image> assets as data URIs before canvas rasterization or SVG download.
 */
export async function buildInlinedFontStyleCss(): Promise<string> {
  const fontUrls = new Set<string>();
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const href = sheet.href;
      if (href && href.includes('fonts.googleapis.com')) {
        fontUrls.add(href);
      }
    } catch {
      // Cross-origin access skipped
    }
  }
  if (fontUrls.size === 0) return '';

  const cssBlocks = await Promise.all(
    Array.from(fontUrls).map(async (cssUrl) => {
      try {
        const res = await fetch(cssUrl);
        if (!res.ok) return '';
        let css = await res.text();
        const urlMatches = Array.from(css.matchAll(/url\((https:\/\/[^)]+)\)/g));
        const uniqueAssetUrls = Array.from(new Set(urlMatches.map((m) => m[1])));
        const dataMap = new Map<string, string>();
        await Promise.all(
          uniqueAssetUrls.map(async (assetUrl) => {
            try {
              const fontRes = await fetch(assetUrl);
              if (!fontRes.ok) return;
              const blob = await fontRes.blob();
              const dataUri = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(String(reader.result));
                reader.onerror = reject;
                reader.readAsDataURL(blob);
              });
              dataMap.set(assetUrl, dataUri);
            } catch {
              // Ignore failed single font subset
            }
          })
        );
        for (const [remoteUrl, dataUri] of dataMap.entries()) {
          css = css.split(remoteUrl).join(dataUri);
        }
        return css;
      } catch {
        return '';
      }
    })
  );

  return cssBlocks.filter(Boolean).join('\n');
}

export async function serializeSvgForExport(svgEl: SVGSVGElement): Promise<string> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll('[data-export-ignore="true"]').forEach((node) => node.remove());

  const [embeddedFontCss] = await Promise.all([
    buildInlinedFontStyleCss(),
    Promise.all(
      Array.from(clone.querySelectorAll('image')).map(async (imgNode) => {
        const href =
          imgNode.getAttribute('href') ||
          imgNode.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
        if (!href || href.startsWith('data:')) return;
        try {
          const res = await fetch(href);
          const blob = await res.blob();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          imgNode.setAttribute('href', dataUrl);
        } catch {
          // Keep original href on fallback
        }
      })
    ),
  ]);

  if (embeddedFontCss) {
    const defs =
      clone.querySelector('defs') ??
      clone.insertBefore(
        document.createElementNS('http://www.w3.org/2000/svg', 'defs'),
        clone.firstChild
      );
    const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleEl.textContent = embeddedFontCss;
    defs.insertBefore(styleEl, defs.firstChild);
  }

  return new XMLSerializer().serializeToString(clone);
}

export async function renderSvgToCanvas(
  svgEl: SVGSVGElement,
  width: number,
  height: number,
  backgroundColor = '#ffffff'
): Promise<HTMLCanvasElement | null> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  const svgText = await serializeSvgForExport(svgEl);
  const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function triggerBinaryDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
