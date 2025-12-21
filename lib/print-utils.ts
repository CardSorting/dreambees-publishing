import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { LessonRenderer } from '../components/education/LessonRenderer';
import { EducationSection, EducationStyleId } from '../types';

export interface PrintSectionData {
  moduleTitle: string;
  section: EducationSection;
  sectionNumber: number;
  styleId: EducationStyleId;
}

export interface PrintExportOptions {
  title: string;
  onProgress: (msg: string, progress?: { current: number; total: number; percentage: number }) => void;
}

// Internal state for the print service
let printContainer: HTMLElement | null = null;
let reactRoots: Array<{ root: Root; container: HTMLElement }> = [];
let renderTimeouts: ReturnType<typeof setTimeout>[] = [];

/**
 * Creates the container element for a single page/section in the print document.
 */
const createSectionElement = (data: PrintSectionData, index: number): HTMLElement => {
  const sectionContainer = document.createElement('div');
  sectionContainer.className = 'print-page education-page';
  sectionContainer.setAttribute('data-module-title', data.moduleTitle);
  sectionContainer.setAttribute('data-section-title', data.section.title);
  sectionContainer.setAttribute('data-section-index', index.toString());
  // Basic page break rule for print
  sectionContainer.style.pageBreakAfter = 'always';
  return sectionContainer;
};

/**
 * Injects the specific CSS required for high-quality printing.
 * This overrides screen styles and ensures correct A4 layout.
 */
const injectPrintStyles = () => {
    if (document.getElementById('print-pdf-styles')) return;

    const style = document.createElement('style');
    style.id = 'print-pdf-styles';
    style.textContent = `
      @media print {
        @page {
          size: A4 portrait;
          margin: 15mm 12mm 15mm 12mm;
          marks: none;
        }
        @page {
          @top-right-corner { content: none; }
          @top-right { content: none; }
          @bottom-right-corner { content: none; }
          @bottom-right { content: none; }
        }
        
        body {
          margin: 0;
          padding: 0;
          background: white;
        }

        /* Typography Optimization */
        body, .education-page {
          font-family: "Georgia", "Times New Roman", "Times", serif;
          font-size: 11pt;
          line-height: 1.65;
          color: #1a1a1a;
          text-rendering: optimizeLegibility;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          font-feature-settings: "kern" 1, "liga" 1, "onum" 1;
        }
        
        /* Color Accuracy */
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact;
        }
        
        /* Layout Safety */
        .education-page [data-block-type] {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        
        .education-page [data-section="content"] {
          overflow: visible !important;
          max-height: none !important;
        }

        /* Hide everything else */
        body > *:not(#print-pdf-container) {
          display: none !important;
        }
        
        #print-pdf-container {
            position: relative !important;
            transform: none !important;
            width: auto !important;
            height: auto !important;
            overflow: visible !important;
        }
      }
      
      @media screen {
        /* Hide container from screen view but keep it renderable */
        #print-pdf-container {
          position: fixed;
          transform: translateX(-9999px);
          top: 0;
          left: 0;
          width: 210mm; /* A4 Width */
          min-height: 100vh;
          z-index: -9999;
          opacity: 1;
          visibility: visible;
          pointer-events: none;
          background: white;
        }
        
        /* Ensure descendants are visible to React/Browser engine */
        #print-pdf-container * {
            visibility: visible !important;
            opacity: 1 !important;
        }
      }
    `;
    document.head.appendChild(style);
};

/**
 * Renders a single React component into the print DOM.
 */
const renderSection = async (
  container: HTMLElement,
  data: PrintSectionData
): Promise<Root> => {
  const root = createRoot(container);
  
  root.render(
    React.createElement(LessonRenderer, {
      data: data.section,
      moduleTitle: data.moduleTitle,
      sectionNumber: data.sectionNumber,
      styleId: data.styleId,
      isPdfExport: true
    })
  );
  
  // Wait for React to perform initial render
  await new Promise(resolve => setTimeout(resolve, 300));
  return root;
};

/**
 * Waits for all images and content to be fully loaded/rendered.
 */
const waitForContentReady = async (): Promise<void> => {
    if (!printContainer) return;

    return new Promise((resolve) => {
        // Safety timeout in case an image hangs
        const overallTimeout = setTimeout(() => {
            console.warn("Content wait timed out, proceeding...");
            resolve();
        }, 15000);
        renderTimeouts.push(overallTimeout);

        const images = Array.from(printContainer!.querySelectorAll('img'));
        
        if (images.length === 0) {
            clearTimeout(overallTimeout);
            resolve();
            return;
        }

        let loaded = 0;
        let hasResolved = false;

        const checkDone = () => {
            loaded++;
            if (loaded >= images.length && !hasResolved) {
                hasResolved = true;
                clearTimeout(overallTimeout);
                resolve();
            }
        };

        images.forEach(img => {
            if (img.complete && img.naturalWidth > 0) {
                checkDone();
            } else {
                img.addEventListener('load', checkDone, { once: true });
                img.addEventListener('error', checkDone, { once: true });
            }
        });
    });
};

/**
 * Cleans up the DOM, React roots, and styles after printing.
 */
const cleanup = () => {
    renderTimeouts.forEach(t => clearTimeout(t));
    renderTimeouts = [];

    // Unmount all roots to prevent memory leaks
    for (let i = reactRoots.length - 1; i >= 0; i--) {
        const { root, container } = reactRoots[i];
        try {
             root.unmount();
             if (container.parentNode) container.parentNode.removeChild(container);
        } catch (e) {
            console.warn('Cleanup error during unmount', e);
        }
    }
    reactRoots = [];

    if (printContainer && printContainer.parentNode) {
        printContainer.parentNode.removeChild(printContainer);
    }
    printContainer = null;

    const style = document.getElementById('print-pdf-styles');
    if (style) style.remove();
    
    // Restore original display of app
    Array.from(document.body.children).forEach((child) => {
        if (child.id !== 'print-pdf-container') {
             (child as HTMLElement).style.display = '';
        }
    });
};

/**
 * Main entry point for PDF export.
 */
export const exportToPDFViaPrint = async (
  sections: PrintSectionData[],
  options: PrintExportOptions
) => {
    // Ensure clean state
    cleanup();

    try {
        injectPrintStyles();

        // 1. Create Container
        printContainer = document.createElement('div');
        printContainer.id = 'print-pdf-container';
        printContainer.setAttribute('data-export-timestamp', Date.now().toString());
        
        // Hide Main App
        Array.from(document.body.children).forEach((child) => {
            if (child.id !== 'print-pdf-container') {
                (child as HTMLElement).style.display = 'none';
            }
        });

        document.body.appendChild(printContainer);

        const docWrapper = document.createElement('div');
        docWrapper.className = 'print-document';
        printContainer.appendChild(docWrapper);

        // 2. Render Loop (Sequential to save memory)
        options.onProgress("Preparing layout...", { current: 0, total: sections.length, percentage: 0 });

        for (let i = 0; i < sections.length; i++) {
            const sectionData = sections[i];
            const sectionEl = createSectionElement(sectionData, i);
            docWrapper.appendChild(sectionEl);

            try {
                const root = await renderSection(sectionEl, sectionData);
                reactRoots.push({ root, container: sectionEl });
            } catch (e) {
                console.error("Render failed for section " + i, e);
                sectionEl.setAttribute('data-render-error', 'true');
            }

            // Update Progress
            options.onProgress(`Rendering page ${i+1} of ${sections.length}...`, { 
                current: i + 1, 
                total: sections.length, 
                percentage: Math.round(((i + 1) / sections.length) * 80)
            });
            
            // Small delay to keep UI responsive and allow browser layout calc
            await new Promise(r => setTimeout(r, 50));
        }

        // 3. Validation & Wait
        options.onProgress("Finalizing images and layout...");
        await waitForContentReady();
        
        // Double RAF for frame stability
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

        // 4. Print
        options.onProgress("Opening print dialog...");
        // Use a small timeout to allow the browser to paint the final state before blocking with print dialog
        await new Promise(r => setTimeout(r, 500));
        
        window.print();

        // 5. Cleanup
        // We delay cleanup to ensure the print dialog has captured the DOM state.
        // In many browsers, print() blocks, so this runs after close.
        setTimeout(cleanup, 1000);

    } catch (e) {
        console.error("Export failed", e);
        cleanup();
        throw e;
    }
};

export const calculateConstraints = () => {
    // A4 dimensions in pixels at 96 DPI
    // 210mm x 297mm -> 794px x 1123px
    // Margins (approx 20mm) -> ~75px
    const MAX_HEIGHT = 1123;
    const MARGIN = 75;
    const CONTENT_WIDTH = 794 - (MARGIN * 2);
    const CONTENT_HEIGHT = MAX_HEIGHT - (MARGIN * 2);
    
    return {
        width: CONTENT_WIDTH,
        height: CONTENT_HEIGHT,
        maxWords: 1500
    };
};