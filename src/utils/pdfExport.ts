import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { PaperSizeId } from '../types';
import { isCapacitorNative, saveNativeBinaryPdfAndShare } from './nativeBridge';

export interface PdfExportOptions {
  html: string;
  title: string;
  paperSize: PaperSizeId;
  filename: string;
}

export async function generatePdfFromHtml(
  opts: PdfExportOptions
): Promise<'shared' | 'downloaded' | 'failed'> {
  const isThermal58 = opts.paperSize === 'thermal58';
  const isThermal80 = opts.paperSize === 'thermal80';
  const viewportWidthPx = isThermal58 ? 380 : isThermal80 ? 520 : 820;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = `${viewportWidthPx}px`;
  iframe.style.height = '1200px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  try {
    // Load HTML inside isolated iframe so Tailwind v4 oklch() styles never break html2canvas
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => resolve(), 2500);
      iframe.onload = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      iframe.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('iframe load failed'));
      };
      iframe.srcdoc = opts.html;
    });

    const doc = iframe.contentDocument;
    if (!doc || !doc.body) {
      return 'failed';
    }

    // Wait briefly for web fonts & layout to settle
    try {
      await (doc as Document & { fonts?: { ready?: Promise<unknown> } }).fonts?.ready;
    } catch {
      // Ignore font ready issues
    }
    await new Promise((r) => window.setTimeout(r, 250));

    // Measure full height of rendered report
    const bodyHeight = Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight, 200);
    iframe.style.height = `${bodyHeight + 40}px`;
    await new Promise((r) => window.setTimeout(r, 80));

    const canvas = await html2canvas(doc.body, {
      scale: isThermal58 ? 2 : 1.75,
      backgroundColor: '#ffffff',
      useCORS: true,
      allowTaint: true,
      logging: false,
      windowWidth: viewportWidthPx,
      windowHeight: bodyHeight + 40,
    });

    const pdfWidthMm = isThermal58 ? 58 : isThermal80 ? 80 : 210;
    const imgWidthMm = pdfWidthMm;
    const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

    let pdf: jsPDF;
    const imgData = canvas.toDataURL('image/jpeg', 0.92);

    if (isThermal58 || isThermal80) {
      // Continuous thermal roll page matching exact receipt height
      pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pdfWidthMm, Math.max(imgHeightMm + 4, 40)],
      });
      pdf.addImage(imgData, 'JPEG', 0, 2, imgWidthMm, imgHeightMm);
    } else {
      // Paginated A4 document
      const pageHeightMm = 297;
      pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      let heightLeft = imgHeightMm;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, imgWidthMm, imgHeightMm);
      heightLeft -= pageHeightMm;

      while (heightLeft > 2) {
        position = -(imgHeightMm - heightLeft);
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidthMm, imgHeightMm);
        heightLeft -= pageHeightMm;
      }
    }

    const safeName = opts.filename.endsWith('.pdf') ? opts.filename : `${opts.filename}.pdf`;

    if (isCapacitorNative()) {
      const dataUri = pdf.output('datauristring');
      const res = await saveNativeBinaryPdfAndShare({
        title: opts.title,
        text: opts.title,
        base64: dataUri,
        filename: safeName,
        openShare: true,
      });
      if (res.ok) return res.shared ? 'shared' : 'downloaded';
    }

    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeName;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => {
      if (link.parentNode) link.parentNode.removeChild(link);
      URL.revokeObjectURL(url);
    }, 60000);
    return 'downloaded';
  } catch {
    return 'failed';
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
