function initializeColorLayerControl(context, canvas) {
    var colorLayers = {
        cyan: true,
        magenta: true,
        yellow: true,
        black: true
    };

    var colorLayerElements = document.querySelectorAll('.color-layer');
    colorLayerElements.forEach(function(element) {
        element.addEventListener('click', function() {
            var color = element.getAttribute('data-color');
            colorLayers[color] = !colorLayers[color];
            console.log(colorLayers)
            renderPDFWithColorLayers(context, canvas, colorLayers);
        });
    });
}

function renderPDFWithColorLayers(context, canvas, colorLayers) {
    var imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    var data = imageData.data;

    console.log(data)

    for (var i = 0; i < data.length; i += 4) {
        var rgb = {r: data[i], g: data[i + 1], b: data[i + 2]};
        var cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);

        if (!colorLayers.cyan) cmyk.c = 0;
        if (!colorLayers.magenta) cmyk.m = 0;
        if (!colorLayers.yellow) cmyk.y = 0;
        if (!colorLayers.black) cmyk.k = 0;

        var newRgb = cmykToRgb(cmyk.c, cmyk.m, cmyk.y, cmyk.k);

        data[i] = newRgb.r;
        data[i + 1] = newRgb.g;
        data[i + 2] = newRgb.b;
    }

    context.putImageData(imageData, 0, 0);
}

function analyzeColors(inst) {
    let pdf = inst.pdf;
    console.log(pdf)
    for (var i = 1; i <= pdf.numPages; i++) {
        pdf.getPage(i).then(function (page) {
            page.getOperatorList().then(function(opList) {
                const svgGfx = new pdfjsLib.SVGGraphics(page.commonObjs, page.objs);
                var viewport = page.getViewport({ scale: inst.scale });
                return svgGfx.getSVG(opList, viewport);
            }).then((svg) => {
                const svgString = new XMLSerializer().serializeToString(svg);
                const cleanedSvgString = svgString.replace(/svg:/g, '');
                inst.svgBackground = new DOMParser().parseFromString(cleanedSvgString, 'image/svg+xml').documentElement;
            })
        });
    }
}

function colorChange(inst, targetColor) {
    let cleanedSvg = inst.svgBackground;
    let colors = getSVGColors(cleanedSvg);
    let colorArr = findSimilarColors(colors, this.inksColor);

    let colorToReplace = colorArr[targetColor].hex;
    let elements = cleanedSvg.querySelectorAll(`[fill="${colorToReplace}"], [stroke="${colorToReplace}"]`);

    elements.forEach(element => {
        if (element.getAttribute('fill') === colorToReplace) {
            element.setAttribute('fill', 'none');
        }
        if (element.getAttribute('stroke') === colorToReplace) {
            element.setAttribute('stroke', 'none');
        }
    });

    inst.svgBackground = cleanedSvg;
    const canvas = document.createElement('canvas');
    const ctx1 = canvas.getContext('2d');

    canvg.Canvg.fromString(ctx1, cleanedSvg.outerHTML).start();
    const base64 = canvas.toDataURL('image/png');
    var fabricObj = inst.fabricObjects[inst.active_canvas];
    fabricObj.setBackgroundImage(base64, fabricObj.renderAll.bind(fabricObj));
}

function colorSimilarity(color1, color2) {
    const r1 = color1[0], g1 = color1[1], b1 = color1[2];
    const r2 = color2[0], g2 = color2[1], b2 = color2[2];

    const distance = Math.sqrt(
        Math.pow(r2 - r1, 2) +
        Math.pow(g2 - g1, 2) +
        Math.pow(b2 - b1, 2)
    );

    const maxDistance = Math.sqrt(
        Math.pow(255, 2) * 3
    );

    return ((maxDistance - distance) / maxDistance) * 100;
}

function findSimilarColors(a, b) {
    const result = {};

    for (const [hex, rgb] of Object.entries(a)) {
        for (const color of b) {
            const similarity = colorSimilarity(rgb, color);
            if (similarity >= 95) {
                result[color] = {
                    hex: hex,
                    rgb: rgb
                };
                break; // Once a similar color is found, no need to check further colors
            }
        }
    }
    return result;
}

function hexToRgb(hex) {
    const bigint = parseInt(hex.slice(1), 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return [r, g, b];
}

function getSVGColors(svgElement) {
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
}

function rgbToCmyk(r, g, b) {
    var c = 1 - (r / 255);
    var m = 1 - (g / 255);
    var y = 1 - (b / 255);
    var k = Math.min(c, m, y);

    if (k === 1) {
        return {c: 0, m: 0, y: 0, k: 1};
    }

    c = (c - k) / (1 - k);
    m = (m - k) / (1 - k);
    y = (y - k) / (1 - k);

    return {c: c, m: m, y: y, k: k};
}

function cmykToRgb(c, m, y, k) {
    var r = 255 * (1 - c) * (1 - k);
    var g = 255 * (1 - m) * (1 - k);
    var b = 255 * (1 - y) * (1 - k);

    return {r: Math.round(r), g: Math.round(g), b: Math.round(b)};
}

function inksToRgb(inks) {
    return inks.map(ink => {
        const r = parseFloat(ink["egInk:r"]);
        const g = parseFloat(ink["egInk:g"]);
        const b = parseFloat(ink["egInk:b"]);
        return egInkToRGB(r, g, b);
    });
}