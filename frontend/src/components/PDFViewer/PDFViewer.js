'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { usePDF } from '@/contexts/PDFContext';
import { getCurrentAnnotationDate, generateAnnotationId, getPixelsPerMM, calculateDistanceInMM } from '@/lib/utils/annotationUtils';

const PDFViewer = ({ url, onReady, onPageUpdated }) => {
  const {
    pdf,
    setPdf,
    setNumberOfPages,
    setPagesRendered,
    scale,
    setScale,
    fabricObjects,
    fabricObjectsData,
    containerDimensions,
    pageDimensions,
    setFormat,
    setOrientation,
    setBackground,
    color,
    fontSize,
    activeTool,
    setActiveTool,
    textBoxText,
    borderColor,
    borderSize,
    setActiveCanvas,
  } = usePDF();

  const containerRef = useRef(null);
  const pagesRenderedRef = useRef(0);
  const pdfjsLib = useRef(null);
  const fabric = useRef(null);
  const isInitialLoad = useRef(true);
  const [librariesLoaded, setLibrariesLoaded] = useState(false);

  // Load external libraries
  useEffect(() => {
    if (typeof window !== 'undefined') {
      let pdfLoaded = false;
      let fabricLoaded = false;

      const checkBothLoaded = () => {
        if (pdfLoaded && fabricLoaded) {
          setLibrariesLoaded(true);
        }
      };

      // Load PDF.js from CDN to avoid webpack issues
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        if (window.pdfjsLib) {
          pdfjsLib.current = window.pdfjsLib;
          pdfjsLib.current.GlobalWorkerOptions.workerSrc = 
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          pdfLoaded = true;
          checkBothLoaded();
        }
      };
      document.head.appendChild(script);

      // Load Fabric.js
      import('fabric').then((module) => {
        fabric.current = module.fabric;
        initializeFabricPrototype();
        fabricLoaded = true;
        checkBothLoaded();
      });
    }
  }, []);

  const initializeFabricPrototype = () => {
    if (!fabric.current) return;
    
    const originalInitialize = fabric.current.Object.prototype.initialize;
    
    fabric.current.Object.prototype.initialize = function(...args) {
      originalInitialize.call(this, ...args);
      
      if (!this.annotationDate) {
        this.annotationDate = getCurrentAnnotationDate();
        this.author = sessionStorage.getItem('user') || 'Guest';
        this.id = generateAnnotationId();
      }

      if (!this.comments) {
        this.comments = [];
      }
    };
  };

  const renderPage = useCallback(async (page, currentScale, canvas) => {
    const viewport = page.getViewport({ scale: currentScale });
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    await page.render(renderContext).promise;

    // Store page and viewport for text extraction
    canvas.pdfPage = page;
    canvas.pdfViewport = viewport;

    return Promise.resolve();
  }, []);

  const renderTextLayer = useCallback(async (fabricObj, canvas, pageIndex) => {
    if (!canvas.pdfPage || !canvas.pdfViewport) return;

    try {
      const textContent = await canvas.pdfPage.getTextContent();
      const viewport = canvas.pdfViewport;
      
      console.log(`\n=== Page ${pageIndex + 1} Texts ===`);
      console.log(`Total items: ${textContent.items.length}`);
      console.log(`Viewport: ${viewport.width} x ${viewport.height}`);
      console.log(`Current zoom: ${fabricObj.getZoom()}`);
      console.log('Font styles available:', textContent.styles);
      
      let overlayCount = 0;
      
      textContent.items.forEach((item, itemIndex) => {
        if (!item.str || item.str.trim() === '') return;

        console.log(`\nText ${itemIndex}: "${item.str}"`);

        // Get transform matrix - this is in PDF coordinates (unscaled)
        const transform = item.transform;
        
        // Transform: [scaleX, skewY, skewX, scaleY, translateX, translateY]
        const tx = transform[4];
        const ty = transform[5];
        const fontHeight = Math.abs(transform[3]);
        
        // Apply viewport transform to get canvas coordinates
        const [x, y] = viewport.convertToViewportPoint(tx, ty);
        const fontSize = fontHeight * viewport.scale;
        
        console.log(`  PDF coords: (${tx.toFixed(2)}, ${ty.toFixed(2)})`);
        console.log(`  Canvas coords: (${x.toFixed(2)}, ${y.toFixed(2)}), fontSize: ${fontSize.toFixed(2)}`);
        console.log(`  Font ID: ${item.fontName}`);
        
        // Get font info from textContent.styles using font ID
        let fontFamily = 'Arial, Helvetica, sans-serif';
        let fontWeight = 'normal';
        
        if (item.fontName && textContent.styles && textContent.styles[item.fontName]) {
          const fontStyle = textContent.styles[item.fontName];
          console.log(`  Font style object:`, fontStyle);
          
          // fontStyle contains: fontFamily, ascent, descent, vertical
          if (fontStyle.fontFamily) {
            const pdfFontFamily = fontStyle.fontFamily.toLowerCase();
            console.log(`  PDF fontFamily from style: "${fontStyle.fontFamily}"`);
            
            // Check for bold in font ID
            const fontId = item.fontName.toLowerCase();
            if (fontId.includes('bold')) fontWeight = 'bold';
            
            // Map PDF font families to CSS
            
              // Use the fontFamily directly with fallback
              fontFamily = `${fontStyle.fontFamily}, Arial, sans-serif`;
            
            
            console.log(`  Mapped to: ${fontFamily} (${fontWeight})`);
          }
        } else if (item.fontName) {
          // Fallback to old method if style not found
          const fontName = item.fontName.toLowerCase();
          console.log(`  Using fallback font detection for: ${item.fontName}`);
          
          if (fontName.includes('bold')) fontWeight = 'bold';
          
          if (fontName.includes('times') || fontName.includes('timesnewroman')) {
            fontFamily = 'Times New Roman, Georgia, serif';
          } else if (fontName.includes('courier')) {
            fontFamily = 'Courier New, Courier, monospace';
          } else if (fontName.includes('helvetica') || fontName.includes('arial')) {
            fontFamily = 'Arial, Helvetica, sans-serif';
          }
          
          console.log(`  Mapped (fallback): ${fontFamily} (${fontWeight})`);
        }
        
        // Calculate text width with detected font
        const tempText = new fabric.current.Text(item.str, {
          fontSize: fontSize,
          fontFamily: fontFamily,
          fontWeight: fontWeight,
        });
        const textWidth = tempText.width;
        
        console.log(`  Text width: ${textWidth.toFixed(2)}`);
        
        // Create overlay rectangle for text area
        const textOverlay = new fabric.current.Rect({
          left: x,
          top: y - fontSize, // Adjust for text baseline
          width: textWidth + fontSize * 0.2,
          height: fontSize * 1.15,
          fill: 'rgba(59, 130, 246, 0.1)',
          stroke: '#3b82f6',
          strokeWidth: 1,
          strokeDashArray: [3, 3],
          opacity: 1,
          selectable: false,
          evented: true,
          hasControls: false,
          hasBorders: false,
          hoverCursor: 'pointer',
          excludeFromExport: true,
          objectCaching: false,
          pdfTextData: {
            text: item.str,
            left: x,
            top: y - fontSize,
            fontSize: fontSize,
            width: textWidth + fontSize * 0.2,
            fontFamily: fontFamily,
            fontWeight: fontWeight,
            itemIndex: itemIndex,
            pageIndex: pageIndex,
          }
        });

        // Click to edit
        textOverlay.on('mousedown', function(e) {
          e.e.preventDefault();
          e.e.stopPropagation();
          createEditableText(fabricObj, this.pdfTextData, this);
        });

        fabricObj.add(textOverlay);
        overlayCount++;
      });

      console.log(`Added ${overlayCount} text overlays`);
      console.log('========================\n');

      fabricObj.renderAll();
    } catch (error) {
      console.error('Error rendering text layer:', error);
    }
  }, []);

  const createEditableText = useCallback((fabricObj, textData, overlayRect) => {
    // Remove overlay
    fabricObj.remove(overlayRect);
    
    // Get the background color from the PDF canvas at this location
    let backgroundColor = '#FFFFFF';
    let detectedTextColor = '#000000';
    
    try {
      // Find the corresponding PDF canvas - need to match by page number
      const canvases = Array.from(document.querySelectorAll('canvas.pdf-canvas'));
      const fabricIndex = fabricObjects.current.indexOf(fabricObj);
      const pdfCanvas = canvases[fabricIndex];
      
      if (pdfCanvas) {
        const ctx = pdfCanvas.getContext('2d');
        const zoom = fabricObj.getZoom();
        
        // Scale coordinates to PDF canvas size
        const x = Math.floor(textData.left / zoom);
        const y = Math.floor(textData.top / zoom);
        const sampleWidth = Math.min(Math.floor(textData.width / zoom), 10);
        const sampleHeight = Math.min(Math.floor(textData.fontSize / zoom), 10);
        
        // Sample background from slightly above text (where background is)
        const bgImageData = ctx.getImageData(x, Math.max(0, y - 2), sampleWidth, 3);
        const bgData = bgImageData.data;
        
        // Calculate average background color
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < bgData.length; i += 4) {
          r += bgData[i];
          g += bgData[i + 1];
          b += bgData[i + 2];
          count++;
        }
        
        if (count > 0) {
          r = Math.round(r / count);
          g = Math.round(g / count);
          b = Math.round(b / count);
          backgroundColor = `rgb(${r}, ${g}, ${b})`;
        }
        
        // Sample text color from the middle of text area
        const textImageData = ctx.getImageData(
          x + Math.floor(sampleWidth / 2), 
          y + Math.floor(sampleHeight / 2), 
          2, 2
        );
        const textData = textImageData.data;
        
        // Get the darkest/most prominent color (likely the text)
        let minBrightness = 999;
        let textR = 0, textG = 0, textB = 0;
        
        for (let i = 0; i < textData.length; i += 4) {
          const brightness = (textData[i] * 299 + textData[i + 1] * 587 + textData[i + 2] * 114) / 1000;
          if (brightness < minBrightness) {
            minBrightness = brightness;
            textR = textData[i];
            textG = textData[i + 1];
            textB = textData[i + 2];
          }
        }
        
        // Only use detected text color if it's significantly different from background
        const bgBrightness = (r * 299 + g * 587 + b * 114) / 1000;
        const textBrightness = (textR * 299 + textG * 587 + textB * 114) / 1000;
        
        if (Math.abs(bgBrightness - textBrightness) > 50) {
          detectedTextColor = `rgb(${textR}, ${textG}, ${textB})`;
          console.log('Detected text color:', detectedTextColor, 'bg:', backgroundColor);
        } else {
          // Fallback: use contrast color
          detectedTextColor = bgBrightness > 128 ? '#000000' : '#FFFFFF';
          console.log('Using contrast color:', detectedTextColor, 'bg brightness:', bgBrightness);
        }
      }
    } catch (error) {
      console.warn('Could not detect colors, using defaults:', error);
      detectedTextColor = '#000000';
    }
    
    // Create cover with detected background color to hide original PDF text
    const whiteCover = new fabric.current.Rect({
      left: textData.left - 1,
      top: textData.top - 1,
      width: textData.width + 2,
      height: textData.fontSize * 1.15 + 2,
      fill: backgroundColor,
      selectable: false,
      evented: false,
      objectCaching: false,
      excludeFromExport: true,
      _pdfTextCover: true,
      _itemIndex: textData.itemIndex,
    });
    
    fabricObj.add(whiteCover);
    fabricObj.sendToBack(whiteCover);

    console.log(textData)
    
    // Determine text color based on background brightness or use detected color
    // Use detectedTextColor which is already calculated above
    const finalTextColor = detectedTextColor;
    const finalFontFamily = textData.fontFamily || 'Arial, Helvetica, sans-serif';
    const finalFontWeight = textData.fontWeight || 'normal';
    
    console.log('Text properties:', { finalTextColor, finalFontFamily, finalFontWeight, backgroundColor });
    
    // Create editable text with fixed width
    const itext = new fabric.current.IText(textData.text, {
      left: textData.left,
      top: textData.top,
      fontSize: textData.fontSize,
      fill: finalTextColor,
      fontFamily: finalFontFamily,
      fontWeight: finalFontWeight,
      lineHeight: 1.15,
      width: textData.width,
      splitByGrapheme: false,
      selectable: true,
      editable: true,
      objectCaching: false,
      _pdfEditableText: true,
      _itemIndex: textData.itemIndex,
      _originalData: textData,
    });

    // Handle editing exit
    itext.on('editing:exited', function() {
      // If text unchanged, restore overlay
      if (this.text === textData.text || this.text.trim() === '') {
        fabricObj.remove(this);
        fabricObj.remove(whiteCover);
        
        // Restore overlay
        const restoredOverlay = new fabric.current.Rect({
          left: textData.left,
          top: textData.top,
          width: textData.width,
          height: textData.fontSize * 1.15,
          fill: 'rgba(59, 130, 246, 0.03)',
          stroke: '#3b82f6',
          strokeWidth: 0.5,
          strokeDashArray: [2, 2],
          opacity: 0.6,
          selectable: false,
          evented: true,
          hasControls: false,
          hasBorders: false,
          hoverCursor: 'pointer',
          objectCaching: false,
          excludeFromExport: true,
          pdfTextData: textData,
        });
        
        restoredOverlay.on('mousedown', function(e) {
          e.e.preventDefault();
          e.e.stopPropagation();
          createEditableText(fabricObj, this.pdfTextData, this);
        });
        
        fabricObj.add(restoredOverlay);
      }
      fabricObj.renderAll();
    });

    fabricObj.add(itext);
    fabricObj.setActiveObject(itext);
    fabricObj.renderAll();
    
    setTimeout(() => {
      itext.enterEditing();
      itext.selectAll();
    }, 10);
  }, []);

  const initFabric = useCallback(() => {
    if (!fabric.current) {
      console.warn('Fabric.js not loaded yet');
      return;
    }
    
    const canvases = containerRef.current?.querySelectorAll('canvas.pdf-canvas');
    console.log('Found canvases:', canvases?.length);
    
    if (!canvases || canvases.length === 0) {
      console.warn('No canvases found');
      return;
    }

    // Clear previous fabric objects (without dispose)
    fabricObjects.current = [];

    canvases.forEach((el, index) => {
      console.log(`Initializing Fabric on canvas ${index}:`, el.id);
      
      const background = el.toDataURL('image/png');
      const fabricObj = new fabric.current.Canvas(el.id, {
        freeDrawingBrush: {
          width: 1,
          color: color,
        },
        renderOnAddRemove: true, // Enable auto-render
      });

      // Store background image reference
      fabricObj._backgroundImage = background;

      // History tracking for undo/redo
      fabricObj._historyUndo = [];
      fabricObj._historyRedo = [];
      fabricObj._historyProcessing = false;

      // Helper: Get annotation objects (exclude PDF text-related)
      const getAnnotationObjects = (fabricObj) => {
        return fabricObj.getObjects().filter(obj => 
          !obj._pdfEditableText && 
          !obj._pdfTextCover && 
          !obj.pdfTextData
        );
      };

      // Helper: Get PDF text-related objects
      const getPDFTextObjects = (fabricObj) => {
        return {
          editableTexts: fabricObj.getObjects().filter(obj => obj._pdfEditableText),
          textCovers: fabricObj.getObjects().filter(obj => obj._pdfTextCover),
          textOverlays: fabricObj.getObjects().filter(obj => obj.pdfTextData && !obj._pdfEditableText && !obj._pdfTextCover),
        };
      };

      // Helper: Create text overlay with event listener
      const createTextOverlay = (overlay, fabricObj) => {
        const newOverlay = new fabric.current.Rect({
          left: overlay.left,
          top: overlay.top,
          width: overlay.width,
          height: overlay.height,
          fill: overlay.fill,
          stroke: overlay.stroke,
          strokeWidth: overlay.strokeWidth,
          strokeDashArray: overlay.strokeDashArray,
          opacity: overlay.opacity,
          selectable: false,
          evented: true,
          hasControls: false,
          hasBorders: false,
          hoverCursor: 'pointer',
          objectCaching: false,
          excludeFromExport: true,
          pdfTextData: overlay.pdfTextData,
        });
        
        newOverlay.on('mousedown', function(e) {
          e.e.preventDefault();
          e.e.stopPropagation();
          createEditableText(fabricObj, this.pdfTextData, this);
        });
        
        return newOverlay;
      };

      // Helper: Restore canvas with background and PDF text objects
      const restoreCanvas = (fabricObj, state, pdfTextObjects) => {
        const { editableTexts, textCovers, textOverlays } = pdfTextObjects;
        const backgroundImage = fabricObj._backgroundImage;
        
        // Clear canvas
        fabricObj.clear();
        
        // Restore background
        if (backgroundImage) {
          fabric.current.Image.fromURL(backgroundImage, (img) => {
            fabricObj.setBackgroundImage(img, fabricObj.renderAll.bind(fabricObj));
          });
        }
        
        // Re-add text overlays with event listeners
        textOverlays.forEach(overlay => {
          fabricObj.add(createTextOverlay(overlay, fabricObj));
        });
        
        // Re-add text covers and editable texts
        textCovers.forEach(cover => fabricObj.add(cover));
        editableTexts.forEach(text => fabricObj.add(text));
        
        // Load state objects
        if (state.objects && state.objects.length > 0) {
          fabric.current.util.enlivenObjects(state.objects, (objects) => {
            objects.forEach(obj => fabricObj.add(obj));
            fabricObj.renderAll();
            fabricObj._historyProcessing = false;
          });
        } else {
          fabricObj.renderAll();
          fabricObj._historyProcessing = false;
        }
      };

      // Save state to history (excluding PDF text-related objects)
      const saveHistory = () => {
        if (fabricObj._historyProcessing) return;
        
        const objects = getAnnotationObjects(fabricObj);
        const json = {
          version: fabricObj.version,
          objects: objects.map(obj => obj.toObject(['id', 'annotationDate', 'author', 'comments', '_itemIndex', '_originalData']))
        };
        
        fabricObj._historyUndo.push(JSON.stringify(json));
        fabricObj._historyRedo = [];
        
        // Limit history size
        if (fabricObj._historyUndo.length > 50) {
          fabricObj._historyUndo.shift();
        }
      };

      // Undo function
      fabricObj.undo = function() {
        if (fabricObj._historyUndo.length > 0) {
          fabricObj._historyProcessing = true;
          
          // Save current state to redo stack
          const objects = getAnnotationObjects(fabricObj);
          const currentState = {
            version: fabricObj.version,
            objects: objects.map(obj => obj.toObject(['id', 'annotationDate', 'author', 'comments', '_itemIndex', '_originalData']))
          };
          fabricObj._historyRedo.push(JSON.stringify(currentState));
          
          // Get previous state and PDF text objects
          const previousState = JSON.parse(fabricObj._historyUndo.pop());
          const pdfTextObjects = getPDFTextObjects(fabricObj);
          
          // Restore canvas
          restoreCanvas(fabricObj, previousState, pdfTextObjects);
        }
      };

      // Redo function
      fabricObj.redo = function() {
        if (fabricObj._historyRedo.length > 0) {
          fabricObj._historyProcessing = true;
          
          // Save current state to undo stack
          const objects = getAnnotationObjects(fabricObj);
          const currentState = {
            version: fabricObj.version,
            objects: objects.map(obj => obj.toObject(['id', 'annotationDate', 'author', 'comments', '_itemIndex', '_originalData']))
          };
          fabricObj._historyUndo.push(JSON.stringify(currentState));
          
          // Get next state and PDF text objects
          const nextState = JSON.parse(fabricObj._historyRedo.pop());
          const pdfTextObjects = getPDFTextObjects(fabricObj);
          
          // Restore canvas
          restoreCanvas(fabricObj, nextState, pdfTextObjects);
        }
      };

      // Track changes for history
      fabricObj.on('object:added', saveHistory);
      fabricObj.on('object:modified', saveHistory);
      fabricObj.on('object:removed', saveHistory);

      // Pan and zoom state
      let isPanning = false;
      let isSpacePressed = false;
      let lastPosX = 0;
      let lastPosY = 0;
      let zoomUpdateTimeout = null;

      // Listen for Space key
      const handleKeyDown = (e) => {
        // Don't intercept Space if user is editing text
        const activeObject = fabricObj.getActiveObject();
        if (activeObject && activeObject.isEditing) {
          return;
        }
        
        if (e.code === 'Space' && !isSpacePressed && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
          isSpacePressed = true;
          fabricObj.defaultCursor = 'grab';
          fabricObj.hoverCursor = 'grab';
          
          // Prevent scrolling on parent container
          if (containerRef.current && containerRef.current.parentElement) {
            containerRef.current.parentElement.style.overflow = 'hidden';
          }
          
          e.preventDefault();
          e.stopPropagation();
        }
      };

      const handleKeyUp = (e) => {
        // Don't intercept Space if user is editing text
        const activeObject = fabricObj.getActiveObject();
        if (activeObject && activeObject.isEditing) {
          return;
        }
        
        if (e.code === 'Space') {
          isSpacePressed = false;
          isPanning = false;
          fabricObj.defaultCursor = 'default';
          fabricObj.hoverCursor = 'move';
          fabricObj.selection = true;
          
          // Restore scrolling on parent container
          if (containerRef.current && containerRef.current.parentElement) {
            containerRef.current.parentElement.style.overflow = 'auto';
          }
          
          e.preventDefault();
          e.stopPropagation();
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);

      // Pinch zoom for macOS trackpad (using wheel event with ctrlKey)
      fabricObj.on('mouse:wheel', function(opt) {
        const evt = opt.e;
        
        // Check if it's a pinch gesture (ctrlKey is set on macOS for pinch)
        if (evt.ctrlKey) {
          const delta = evt.deltaY;
          let zoom = fabricObj.getZoom();
          zoom *= 0.999 ** delta;
          if (zoom > 20) zoom = 20;
          if (zoom < 0.1) zoom = 0.1;
          fabricObj.zoomToPoint({ x: evt.offsetX, y: evt.offsetY }, zoom);
          
          // Update context scale state with debounce
          if (zoomUpdateTimeout) {
            clearTimeout(zoomUpdateTimeout);
          }
          zoomUpdateTimeout = setTimeout(() => {
            setScale(zoom);
          }, 100);
          
          opt.e.preventDefault();
          opt.e.stopPropagation();
          return false;
        }
      });

      fabricObj.on('mouse:down', function(opt) {
        const evt = opt.e;
        if (isSpacePressed) {
          isPanning = true;
          fabricObj.selection = false;
          lastPosX = evt.clientX;
          lastPosY = evt.clientY;
          fabricObj.setCursor('grabbing');
          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();
          opt.e.preventDefault();
          opt.e.stopPropagation();
          return false;
        }
      });

      fabricObj.on('mouse:move', function(opt) {
        if (isPanning && isSpacePressed) {
          const evt = opt.e;
          const vpt = fabricObj.viewportTransform;
          vpt[4] += evt.clientX - lastPosX;
          vpt[5] += evt.clientY - lastPosY;
          fabricObj.requestRenderAll();
          lastPosX = evt.clientX;
          lastPosY = evt.clientY;
          evt.preventDefault();
          evt.stopPropagation();
          evt.stopImmediatePropagation();
          opt.e.preventDefault();
          opt.e.stopPropagation();
          return false;
        }
      });

      fabricObj.on('mouse:up', function(opt) {
        if (isPanning) {
          fabricObj.setViewportTransform(fabricObj.viewportTransform);
          isPanning = false;
          if (isSpacePressed) {
            fabricObj.setCursor('grab');
          } else {
            fabricObj.setCursor('default');
          }
          opt.e.preventDefault();
          opt.e.stopPropagation();
          return false;
        }
      });

      // Store cleanup function
      fabricObj._cleanupListeners = () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        if (zoomUpdateTimeout) {
          clearTimeout(zoomUpdateTimeout);
        }
      };

      fabricObjects.current.push(fabricObj);

      if (fabricObjectsData.current[index]) {
        fabricObj.loadFromJSON(fabricObjectsData.current[index], () => {
          if (fabricObj && fabricObj.renderAll) {
            try {
              fabricObj.renderAll();
            } catch (e) {
              console.warn('Error rendering after JSON load:', e);
            }
          }
        });
      }

      if (typeof onPageUpdated === 'function') {
        fabricObj.on('object:added', () => {
          const oldValue = { ...fabricObjectsData.current[index] };
          fabricObjectsData.current[index] = fabricObj.toJSON(['annotationDate', 'id', 'author', 'comments']);
          onPageUpdated(index + 1, oldValue, fabricObjectsData.current[index]);
        });
      }

      if (!fabricObjects.current.background) {
        setBackground(background);
      }

      // Set background and render immediately
      fabricObj.setBackgroundImage(background, () => {
        console.log(`Background set for canvas ${index}`);
        
        // Render text layer
        renderTextLayer(fabricObj, el, index);
        
        // Immediate render
        if (fabricObj && fabricObj.renderAll && fabricObj.contextContainer) {
          try {
            fabricObj.renderAll();
            console.log(`Canvas ${index} rendered successfully`);
          } catch (e) {
            console.warn('Error in render:', e);
          }
        }
      });

      fabricObj.upperCanvasEl.addEventListener('click', (event) => {
        setActiveCanvas(index);
        handleFabricClick(event, fabricObj);
      });

      fabricObj.on('after:render', () => {
        fabricObjectsData.current[index] = fabricObj.toJSON(['annotationDate', 'id', 'author', 'comments']);
        fabricObj.off('after:render');
      });

      // Add keyboard event for delete
      fabricObj.upperCanvasEl.tabIndex = 1000 + index;
      fabricObj.upperCanvasEl.addEventListener('keydown', (e) => {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          const activeObject = fabricObj.getActiveObject();
          if (activeObject) {
            e.preventDefault();
            
            // Check if it's a multiple selection (ActiveSelection)
            if (activeObject.type === 'activeSelection') {
              // Remove all selected objects
              activeObject.forEachObject((obj) => {
                fabricObj.remove(obj);
              });
              fabricObj.discardActiveObject();
            } else {
              // Remove single object
              fabricObj.remove(activeObject);
            }
            
            fabricObj.renderAll();
          }
        }
      });

      // Enable text editing on double click
      fabricObj.on('mouse:dblclick', (options) => {
        const target = options.target;
        if (target && target.type === 'i-text') {
          target.enterEditing();
          target.selectAll();
        }
      });

      // Ctrl+Click to add editable text overlay on PDF text
      fabricObj.upperCanvasEl.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey) {
          const rect = fabricObj.upperCanvasEl.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          
          // Create editable text at clicked position
          const editableText = new fabric.current.IText('Text', {
            left: x,
            top: y,
            fontSize: 16,
            fill: '#000000',
            fontFamily: 'Arial',
            selectable: true,
            editable: true,
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
          });

          fabricObj.add(editableText);
          fabricObj.setActiveObject(editableText);
          setTimeout(() => {
            editableText.enterEditing();
            editableText.selectAll();
          }, 50);
        }
      });

      // Handle text modifications
      fabricObj.on('text:changed', () => {
        fabricObj.renderAll();
      });

      fabricObj.on('object:modified', () => {
        const oldValue = { ...fabricObjectsData.current[index] };
        fabricObjectsData.current[index] = fabricObj.toJSON(['annotationDate', 'id', 'author', 'comments']);
        if (typeof onPageUpdated === 'function') {
          onPageUpdated(index + 1, oldValue, fabricObjectsData.current[index]);
        }
      });

      if (index === canvases.length - 1 && typeof onReady === 'function') {
        onReady();
      }
    });
  }, [color, onPageUpdated, onReady, setActiveCanvas, setBackground, fabricObjects, fabricObjectsData, renderTextLayer]);

  const handleFabricClick = useCallback((event, fabricObj) => {
    if (!fabric.current) return;
    
    let toolObj;

    if (activeTool === 2) {
      // Text tool
      toolObj = new fabric.current.IText(textBoxText, {
        left: event.clientX - fabricObj.upperCanvasEl.getBoundingClientRect().left,
        top: event.clientY - fabricObj.upperCanvasEl.getBoundingClientRect().top,
        fill: color,
        fontSize: fontSize,
        selectable: true,
      });
      
      if (toolObj) {
        fabricObj.add(toolObj);
      }
    }
    // Note: Meter tool (activeTool === 5) is now handled in separate useEffect with mouse events
  }, [activeTool, textBoxText, color, fontSize]);

  useEffect(() => {
    if (!url || !containerRef.current || !librariesLoaded || !pdfjsLib.current) return;

    const loadPDF = async () => {
      try {
        // Safely clean up existing fabric objects
        fabricObjects.current.forEach(fabricObj => {
          if (fabricObj) {
            try {
              // Clean up custom event listeners
              if (fabricObj._cleanupListeners) {
                fabricObj._cleanupListeners();
              }
              // Clear objects first
              fabricObj.clear();
              // Remove event listeners
              fabricObj.off();
              // Set canvas elements to null to prevent disposal errors
              fabricObj.wrapperEl = null;
              fabricObj.cacheCanvasEl = null;
              fabricObj.contextCache = null;
              fabricObj.contextTop = null;
              fabricObj.contextContainer = null;
              // Don't call dispose - it tries to remove elements that may already be gone
            } catch (e) {
              console.warn('Error cleaning fabric object:', e);
            }
          }
        });
        fabricObjects.current = [];
        fabricObjectsData.current = [];

        // Clear existing canvases safely
        if (containerRef.current) {
          while (containerRef.current.firstChild) {
            try {
              containerRef.current.removeChild(containerRef.current.firstChild);
            } catch (e) {
              console.warn('Error removing canvas:', e);
            }
          }
        }

        const loadingTask = pdfjsLib.current.getDocument(url);
        const pdfDoc = await loadingTask.promise;
        
        setPdf(pdfDoc);
        setNumberOfPages(pdfDoc.numPages);
        pagesRenderedRef.current = 0;

        for (let i = 1; i <= pdfDoc.numPages; i++) {
          const page = await pdfDoc.getPage(i);
          
          if (!fabricObjects.current.format || !fabricObjects.current.orientation) {
            const originalViewport = page.getViewport({ scale: 1 });
            setFormat([originalViewport.width, originalViewport.height]);
            setOrientation(originalViewport.width > originalViewport.height ? 'landscape' : 'portrait');
            
            // Store page dimensions for fit to page/width calculations
            pageDimensions.current = {
              width: originalViewport.width,
              height: originalViewport.height
            };
            console.log('Page dimensions set:', pageDimensions.current);
          }

          const viewport = page.getViewport({ scale: scale });
          const canvasId = `page-${page.pageNumber}-canvas`;
          
          const canvas = document.createElement('canvas');
          canvas.id = canvasId;
          canvas.className = 'pdf-canvas';
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          canvas.style.display = 'block';
          canvas.style.margin = '10px auto';
          containerRef.current.appendChild(canvas);

          await renderPage(page, scale, canvas);
          pagesRenderedRef.current++;
          setPagesRendered(pagesRenderedRef.current);

          console.log(`Page ${i + 1} rendered, canvas size: ${canvas.width}x${canvas.height}`);

          if (pagesRenderedRef.current === pdfDoc.numPages) {
            // Wait for all canvases to be in DOM
            setTimeout(() => {
              console.log('Initializing Fabric.js...');
              initFabric();
              // Mark initial load as complete
              isInitialLoad.current = false;
            }, 200);
          }
        }
      } catch (error) {
        console.error('Error loading PDF:', error);
      }
    };

    loadPDF();
  }, [url, librariesLoaded]);

  // Update container dimensions on mount and resize
  useEffect(() => {
    const updateContainerDimensions = () => {
      if (containerRef.current && containerRef.current.parentElement) {
        // Get parent .pdf-content dimensions
        const rect = containerRef.current.parentElement.getBoundingClientRect();
        containerDimensions.current = {
          width: rect.width,
          height: rect.height
        };
        console.log('Container dimensions updated:', containerDimensions.current);
      }
    };

    // Initial update with slight delay to ensure DOM is ready
    setTimeout(updateContainerDimensions, 100);
    
    window.addEventListener('resize', updateContainerDimensions);
    
    return () => {
      window.removeEventListener('resize', updateContainerDimensions);
    };
  }, [containerDimensions]);

  // Handle scale changes with Fabric zoom
  useEffect(() => {
    if (!fabricObjects.current || fabricObjects.current.length === 0 || isInitialLoad.current) {
      return;
    }
    
    console.log('Scale changed to:', scale);
    
    // Apply zoom to all fabric canvases
    fabricObjects.current.forEach((fabricObj) => {
      if (fabricObj && fabricObj.setZoom) {
        fabricObj.setZoom(scale);
        fabricObj.renderAll();
      }
    });
  }, [scale]);

  // Handle rectangle drawing
  useEffect(() => {
    if (!fabric.current || activeTool !== 4) return;

    fabricObjects.current.forEach((fabricObj) => {
      if (!fabricObj) return;

      fabricObj.off('mouse:down');
      fabricObj.off('mouse:move');
      fabricObj.off('mouse:up');

      let isMouseDown = false;
      let origX, origY;
      let rect;

      fabricObj.on('mouse:down', function(options) {
        if (activeTool !== 4) return;
        isMouseDown = true;
        const pointer = fabricObj.getPointer(options.e);
        origX = pointer.x;
        origY = pointer.y;

        rect = new fabric.current.Rect({
          left: origX,
          top: origY,
          width: 0,
          height: 0,
          fill: color,
          stroke: borderColor,
          strokeWidth: borderSize,
          selectable: true,
        });

        fabricObj.add(rect);
      });

      fabricObj.on('mouse:move', function(options) {
        if (!isMouseDown) return;
        const pointer = fabricObj.getPointer(options.e);

        if (rect) {
          rect.set({
            width: Math.abs(pointer.x - origX),
            height: Math.abs(pointer.y - origY),
          });
          rect.set({
            left: pointer.x > origX ? origX : pointer.x,
            top: pointer.y > origY ? origY : pointer.y,
          });
          fabricObj.renderAll();
        }
      });

      fabricObj.on('mouse:up', function() {
        isMouseDown = false;
        // Auto-switch to selector mode after rectangle is drawn
        setTimeout(() => {
          setActiveTool(0);
          fabricObjects.current.forEach(obj => {
            if (obj) obj.isDrawingMode = false;
          });
        }, 100);
      });
    });

    return () => {
      fabricObjects.current.forEach((fabricObj) => {
        if (fabricObj) {
          fabricObj.off('mouse:down');
          fabricObj.off('mouse:move');
          fabricObj.off('mouse:up');
        }
      });
    };
  }, [activeTool, color, borderColor, borderSize]);

  // Handle arrow drawing
  useEffect(() => {
    if (!fabric.current || activeTool !== 3) return;

    fabricObjects.current.forEach((fabricObj) => {
      if (!fabricObj) return;

      fabricObj.off('mouse:down');
      fabricObj.off('mouse:move');
      fabricObj.off('mouse:up');

      let isMouseDown = false;
      let origX, origY;
      let line;

      fabricObj.on('mouse:down', function(options) {
        if (activeTool !== 3) return;
        isMouseDown = true;
        const pointer = fabricObj.getPointer(options.e);
        origX = pointer.x;
        origY = pointer.y;

        const points = [origX, origY, origX, origY];
        line = new fabric.current.Line(points, {
          stroke: color,
          strokeWidth: borderSize || 2,
          selectable: true,
        });

        fabricObj.add(line);
      });

      fabricObj.on('mouse:move', function(options) {
        if (!isMouseDown) return;
        const pointer = fabricObj.getPointer(options.e);

        if (line) {
          line.set({
            x2: pointer.x,
            y2: pointer.y
          });
          fabricObj.renderAll();
        }
      });

      fabricObj.on('mouse:up', function() {
        isMouseDown = false;
        // Auto-switch to selector mode after arrow is drawn
        setTimeout(() => {
          setActiveTool(0);
          fabricObjects.current.forEach(obj => {
            if (obj) obj.isDrawingMode = false;
          });
        }, 100);
      });
    });

    return () => {
      fabricObjects.current.forEach((fabricObj) => {
        if (fabricObj) {
          fabricObj.off('mouse:down');
          fabricObj.off('mouse:move');
          fabricObj.off('mouse:up');
        }
      });
    };
  }, [activeTool, color, borderSize]);

  // Handle meter/measurement tool
  useEffect(() => {
    if (!fabric.current || activeTool !== 5) return;

    fabricObjects.current.forEach((fabricObj) => {
      if (!fabricObj) return;

      fabricObj.off('mouse:down');
      fabricObj.off('mouse:move');
      fabricObj.off('mouse:up');

      let isMouseDown = false;
      let origX, origY;
      let line, measurementText;
      
      // Get the PDF canvas to access viewport information
      const canvases = Array.from(document.querySelectorAll('canvas.pdf-canvas'));
      const fabricIndex = fabricObjects.current.indexOf(fabricObj);
      const pdfCanvas = canvases[fabricIndex];
      const viewport = pdfCanvas?.pdfViewport;

      fabricObj.on('mouse:down', function(options) {
        if (activeTool !== 5) return;
        isMouseDown = true;
        const pointer = fabricObj.getPointer(options.e);
        origX = pointer.x;
        origY = pointer.y;

        const points = [origX, origY, origX, origY];
        line = new fabric.current.Line(points, {
          stroke: '#FF0000',
          strokeWidth: 2,
          selectable: true,
          hasControls: false,
        });

        fabricObj.add(line);
      });

      fabricObj.on('mouse:move', function(options) {
        if (!isMouseDown) return;
        const pointer = fabricObj.getPointer(options.e);

        if (line) {
          line.set({
            x2: pointer.x,
            y2: pointer.y
          });

          // Calculate distance in millimeters using viewport scale
          // Fabric getPointer() returns coordinates in canvas space
          
          // Distance in canvas pixels
          const dx = pointer.x - origX;
          const dy = pointer.y - origY;
          const distanceInCanvasPixels = Math.sqrt(dx * dx + dy * dy);
          
          // Get the actual scale from viewport
          // viewport.scale is the ratio between canvas pixels and PDF points
          const viewportScale = viewport ? viewport.scale : scale;
          
          // Convert canvas pixels to PDF points
          // distanceInCanvasPixels / viewportScale = distance in PDF points
          // In PDF: 72 points = 1 inch = 25.4 mm
          const distanceInPoints = distanceInCanvasPixels / viewportScale;
          const distanceInMM = distanceInPoints * (25.4 / 72);

          console.log({
            canvasPixels: distanceInCanvasPixels.toFixed(2),
            viewportScale: viewportScale.toFixed(2),
            scalePropr: scale.toFixed(2),
            points: distanceInPoints.toFixed(2),
            mm: distanceInMM.toFixed(2),
            pointer1: { x: origX.toFixed(2), y: origY.toFixed(2) },
            pointer2: { x: pointer.x.toFixed(2), y: pointer.y.toFixed(2) }
          });

          // Remove old measurement text if exists
          if (measurementText) {
            fabricObj.remove(measurementText);
          }

          // Add measurement text
          const midX = (origX + pointer.x) / 2;
          const midY = (origY + pointer.y) / 2;
          
          measurementText = new fabric.current.Text(`${distanceInMM.toFixed(2)} mm`, {
            left: midX,
            top: midY - 15,
            fontSize: 14,
            fill: '#FF0000',
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            selectable: false,
            evented: false,
          });

          fabricObj.add(measurementText);
          fabricObj.renderAll();
        }
      });

      fabricObj.on('mouse:up', function() {
        isMouseDown = false;
        
        // Make measurement text permanent and selectable
        if (measurementText) {
          measurementText.set({
            selectable: true,
            evented: true,
          });
        }

        // Auto-switch to selector mode after measurement is drawn
        setTimeout(() => {
          setActiveTool(0);
          fabricObjects.current.forEach(obj => {
            if (obj) obj.isDrawingMode = false;
          });
        }, 100);
      });
    });

    return () => {
      fabricObjects.current.forEach((fabricObj) => {
        if (fabricObj) {
          fabricObj.off('mouse:down');
          fabricObj.off('mouse:move');
          fabricObj.off('mouse:up');
        }
      });
    };
  }, [activeTool, scale]);

  // Global Space key handler to prevent default scrolling
  useEffect(() => {
    const preventSpaceScroll = (e) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
      }
    };

    document.addEventListener('keydown', preventSpaceScroll);
    return () => {
      document.removeEventListener('keydown', preventSpaceScroll);
    };
  }, []);

  // Global undo/redo handler
  useEffect(() => {
    const handleUndoRedo = (e) => {
      // Check if user is typing in input/textarea
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
      }

      // Check if editing text in Fabric
      const activeCanvas = fabricObjects.current.find(obj => {
        const activeObj = obj?.getActiveObject();
        return activeObj && activeObj.isEditing;
      });
      if (activeCanvas) return;

      // Ctrl+Z or Cmd+Z for undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        fabricObjects.current.forEach(fabricObj => {
          if (fabricObj && fabricObj.undo) {
            fabricObj.undo();
          }
        });
      }

      // Ctrl+Shift+Z or Cmd+Shift+Z or Ctrl+Y for redo
      if (((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z') || 
          ((e.ctrlKey || e.metaKey) && e.key === 'y')) {
        e.preventDefault();
        fabricObjects.current.forEach(fabricObj => {
          if (fabricObj && fabricObj.redo) {
            fabricObj.redo();
          }
        });
      }
    };

    document.addEventListener('keydown', handleUndoRedo);
    return () => {
      document.removeEventListener('keydown', handleUndoRedo);
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      id="pdf-container" 
      className="pdf-container"
      tabIndex={0}
      style={{ outline: 'none' }}
    />
  );
};

export default PDFViewer;
