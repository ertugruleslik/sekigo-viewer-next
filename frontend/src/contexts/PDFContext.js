'use client';

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';

const PDFContext = createContext(null);

export const usePDF = () => {
  const context = useContext(PDFContext);
  if (!context) {
    throw new Error('usePDF must be used within a PDFProvider');
  }
  return context;
};

export const PDFProvider = ({ children }) => {
  const [pdf, setPdf] = useState(null);
  const [numberOfPages, setNumberOfPages] = useState(0);
  const [pagesRendered, setPagesRendered] = useState(0);
  const [activeTool, setActiveTool] = useState(0);
  const [activeCanvas, setActiveCanvas] = useState(0);
  const [scale, setScale] = useState(1.3);
  const [color, setColor] = useState('#212121');
  const [borderColor, setBorderColor] = useState('#000000');
  const [borderSize, setBorderSize] = useState(1);
  const [fontSize, setFontSize] = useState(16);
  const [textBoxText, setTextBoxText] = useState('Sample Text');
  const [format, setFormat] = useState(null);
  const [orientation, setOrientation] = useState(null);
  const [background, setBackground] = useState(null);
  const [inksColor, setInksColor] = useState(null);
  const [svgBackground, setSvgBackground] = useState(null);

  const fabricObjects = useRef([]);
  const fabricObjectsData = useRef([]);
  const containerDimensions = useRef({ width: 0, height: 0 });
  const pageDimensions = useRef({ width: 0, height: 0 });

  const updateScale = useCallback((newScale) => {
    setScale(newScale);
  }, []);

  const fitToPage = useCallback(() => {
    const { width: containerWidth, height: containerHeight } = containerDimensions.current;
    const { width: pageWidth, height: pageHeight } = pageDimensions.current;
    
    console.log('fitToPage called:', { containerWidth, containerHeight, pageWidth, pageHeight });
    
    if (!containerWidth || !containerHeight || !pageWidth || !pageHeight) {
      console.warn('Container or page dimensions not available', containerDimensions.current, pageDimensions.current);
      return;
    }
    
    // Add padding (40px on each side)
    const availableWidth = containerWidth - 80;
    const availableHeight = containerHeight - 80;
    
    // Calculate scale to fit both width and height
    const scaleX = availableWidth / pageWidth;
    const scaleY = availableHeight / pageHeight;
    const newScale = Math.min(scaleX, scaleY);
    
    console.log('fitToPage calculated scale:', newScale);
    setScale(Math.max(0.1, Math.min(newScale, 6.0)));
  }, []);

  const fitToWidth = useCallback(() => {
    const { width: containerWidth } = containerDimensions.current;
    const { width: pageWidth } = pageDimensions.current;
    
    console.log('fitToWidth called:', { containerWidth, pageWidth });
    
    if (!containerWidth || !pageWidth) {
      console.warn('Container or page width not available', containerDimensions.current, pageDimensions.current);
      return;
    }
    
    // Add padding (40px on each side)
    const availableWidth = containerWidth - 80;
    const newScale = availableWidth / pageWidth;
    
    console.log('fitToWidth calculated scale:', newScale);
    setScale(Math.max(0.1, Math.min(newScale, 6.0)));
  }, []);

  const zoomIn = useCallback(() => {
    setScale(prevScale => Math.min(prevScale + 0.2, 3.0));
  }, []);

  const zoomOut = useCallback(() => {
    setScale(prevScale => Math.max(prevScale - 0.2, 0.2));
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1.3);
  }, []);

  const enableSelector = useCallback(() => {
    setActiveTool(0);
    fabricObjects.current.forEach(fabricObj => {
      if (fabricObj) {
        fabricObj.isDrawingMode = false;
      }
    });
  }, []);

  const enablePencil = useCallback(() => {
    setActiveTool(1);
    fabricObjects.current.forEach(fabricObj => {
      if (fabricObj) {
        fabricObj.isDrawingMode = true;
        // Auto-switch to selector after drawing
        fabricObj.off('path:created');
        fabricObj.on('path:created', () => {
          setTimeout(() => {
            fabricObj.isDrawingMode = false;
            setActiveTool(0);
          }, 100);
        });
      }
    });
  }, []);

  const enableAddText = useCallback((text) => {
    setActiveTool(2);
    if (typeof text === 'string') {
      setTextBoxText(text);
    }
    fabricObjects.current.forEach(fabricObj => {
      if (fabricObj) {
        fabricObj.isDrawingMode = false;
      }
    });
    // Auto-switch to selector after text added
    setTimeout(() => setActiveTool(0), 100);
  }, []);

  const enableRectangle = useCallback(() => {
    setActiveTool(4);
    fabricObjects.current.forEach(fabricObj => {
      if (fabricObj) {
        fabricObj.isDrawingMode = false;
      }
    });
  }, []);

  const enableMeter = useCallback(() => {
    setActiveTool(5);
    fabricObjects.current.forEach(fabricObj => {
      if (fabricObj) {
        fabricObj.isDrawingMode = false;
      }
    });
  }, []);

  const enableAddArrow = useCallback(() => {
    setActiveTool(3);
    fabricObjects.current.forEach(fabricObj => {
      if (fabricObj) {
        fabricObj.isDrawingMode = false;
      }
    });
  }, []);

  const clearActivePage = useCallback(() => {
    const fabricObj = fabricObjects.current[activeCanvas];
    if (fabricObj) {
      const bg = fabricObj.backgroundImage;
      if (window.confirm('Are you sure?')) {
        fabricObj.clear();
        fabricObj.setBackgroundImage(bg, fabricObj.renderAll.bind(fabricObj));
      }
    }
  }, [activeCanvas]);

  const deleteSelectedObject = useCallback(() => {
    const fabricObj = fabricObjects.current[activeCanvas];
    if (fabricObj) {
      const activeObject = fabricObj.getActiveObject();
      if (activeObject) {
        fabricObj.remove(activeObject);
      }
    }
  }, [activeCanvas]);

  const setBrushSize = useCallback((size) => {
    fabricObjects.current.forEach(fabricObj => {
      if (fabricObj && fabricObj.freeDrawingBrush) {
        fabricObj.freeDrawingBrush.width = parseInt(size, 10) || 1;
      }
    });
  }, []);

  const updateColor = useCallback((newColor) => {
    setColor(newColor);
    fabricObjects.current.forEach(fabricObj => {
      if (fabricObj && fabricObj.freeDrawingBrush) {
        fabricObj.freeDrawingBrush.color = newColor;
      }
    });
  }, []);

  const serializePdf = useCallback((callback) => {
    const pageAnnotations = [];
    fabricObjects.current.forEach((fabricObject) => {
      if (fabricObject) {
        const annotationsWithDate = fabricObject.toJSON(['annotationDate', 'id', 'author', 'comments']);
        delete annotationsWithDate.backgroundImage;
        pageAnnotations.push(annotationsWithDate);
      }
    });

    if (pageAnnotations.length === fabricObjects.current.length) {
      const data = {
        page_setup: {
          format: format,
          orientation: orientation,
          scale: scale
        },
        pages: pageAnnotations,
      };
      callback(JSON.stringify(data));
    }
  }, [format, orientation, scale]);

  const loadFromJSON = useCallback((jsonData) => {
    const { page_setup, pages } = jsonData;
    const pagesData = pages || jsonData;

    if (page_setup && page_setup.format && page_setup.orientation) {
      setFormat(page_setup.format);
      setOrientation(page_setup.orientation);
    }

    fabricObjects.current.forEach((fabricObj, index) => {
      if (fabricObj && pagesData.length > index) {
        fabricObj.loadFromJSON(pagesData[index], () => {
          fabricObjectsData.current[index] = fabricObj.toJSON();
        });
      }
    });
  }, []);

  const value = {
    pdf,
    setPdf,
    numberOfPages,
    setNumberOfPages,
    pagesRendered,
    setPagesRendered,
    activeTool,
    setActiveTool,
    activeCanvas,
    setActiveCanvas,
    scale,
    setScale: updateScale,
    color,
    setColor: updateColor,
    borderColor,
    setBorderColor,
    borderSize,
    setBorderSize,
    fontSize,
    setFontSize,
    textBoxText,
    setTextBoxText,
    format,
    setFormat,
    orientation,
    setOrientation,
    background,
    setBackground,
    inksColor,
    setInksColor,
    svgBackground,
    setSvgBackground,
    fabricObjects,
    fabricObjectsData,
    containerDimensions,
    pageDimensions,
    zoomIn,
    zoomOut,
    resetZoom,
    fitToPage,
    fitToWidth,
    enableSelector,
    enablePencil,
    enableAddText,
    enableRectangle,
    enableMeter,
    enableAddArrow,
    clearActivePage,
    deleteSelectedObject,
    setBrushSize,
    serializePdf,
    loadFromJSON,
  };

  return <PDFContext.Provider value={value}>{children}</PDFContext.Provider>;
};
