export const rgbToCmyk = (r, g, b) => {
  const c = 1 - (r / 255);
  const m = 1 - (g / 255);
  const y = 1 - (b / 255);
  const k = Math.min(c, m, y);

  if (k === 1) {
    return { c: 0, m: 0, y: 0, k: 1 };
  }

  return {
    c: (c - k) / (1 - k),
    m: (m - k) / (1 - k),
    y: (y - k) / (1 - k),
    k: k
  };
};

export const cmykToRgb = (c, m, y, k) => {
  const r = 255 * (1 - c) * (1 - k);
  const g = 255 * (1 - m) * (1 - k);
  const b = 255 * (1 - y) * (1 - k);

  return {
    r: Math.round(r),
    g: Math.round(g),
    b: Math.round(b)
  };
};

export const hexToRgb = (hex) => {
  const bigint = parseInt(hex.slice(1), 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return [r, g, b];
};

export const colorSimilarity = (color1, color2) => {
  const r1 = color1[0], g1 = color1[1], b1 = color1[2];
  const r2 = color2[0], g2 = color2[1], b2 = color2[2];

  const distance = Math.sqrt(
    Math.pow(r2 - r1, 2) +
    Math.pow(g2 - g1, 2) +
    Math.pow(b2 - b1, 2)
  );

  const maxDistance = Math.sqrt(Math.pow(255, 2) * 3);

  return ((maxDistance - distance) / maxDistance) * 100;
};

export const findSimilarColors = (colorMap, targetColors) => {
  const result = {};

  for (const [hex, rgb] of Object.entries(colorMap)) {
    for (const color of targetColors) {
      const similarity = colorSimilarity(rgb, color);
      if (similarity >= 95) {
        result[color] = {
          hex: hex,
          rgb: rgb
        };
        break;
      }
    }
  }
  return result;
};

export const getSVGColors = (svgElement) => {
  const colors = {};
  const elements = svgElement.querySelectorAll('*');

  elements.forEach(element => {
    const fillColor = element.getAttribute('fill');

    if (fillColor && fillColor !== 'none') {
      if (!colors[fillColor]) {
        colors[fillColor] = hexToRgb(fillColor);
      }
    }
  });

  return colors;
};

export const inksToRgb = (inks) => {
  return inks.map(ink => {
    const r = parseFloat(ink["egInk:r"]);
    const g = parseFloat(ink["egInk:g"]);
    const b = parseFloat(ink["egInk:b"]);
    return [
      Math.round(r * 255),
      Math.round(g * 255),
      Math.round(b * 255)
    ];
  });
};

export const renderPDFWithColorLayers = (context, canvas, colorLayers) => {
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const rgb = { r: data[i], g: data[i + 1], b: data[i + 2] };
    const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);

    if (!colorLayers.cyan) cmyk.c = 0;
    if (!colorLayers.magenta) cmyk.m = 0;
    if (!colorLayers.yellow) cmyk.y = 0;
    if (!colorLayers.black) cmyk.k = 0;

    const newRgb = cmykToRgb(cmyk.c, cmyk.m, cmyk.y, cmyk.k);

    data[i] = newRgb.r;
    data[i + 1] = newRgb.g;
    data[i + 2] = newRgb.b;
  }

  context.putImageData(imageData, 0, 0);
};
