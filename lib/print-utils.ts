
export const printSection = () => {
    window.print();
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
