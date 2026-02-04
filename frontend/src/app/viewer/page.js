'use client';

import React, { useState, useRef, useEffect } from 'react';
import { PDFProvider, usePDF } from '@/contexts/PDFContext';
import PDFViewer from '@/components/PDFViewer/PDFViewer';
import Toolbar from '@/components/Toolbar/Toolbar';
import ZoomControls from '@/components/Toolbar/ZoomControls';
import AnnotationSidebar from '@/components/AnnotationSidebar/AnnotationSidebar';
import ColorSeparation from '@/components/ColorSeparation/ColorSeparation';
import ColorLayerControl from '@/components/ColorSeparation/ColorLayerControl';
import '../pdfviewer.css';

function PDFViewerContent() {
  const [showAnnotations, setShowAnnotations] = useState(false);
  const [showColorSeparation, setShowColorSeparation] = useState(false);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [pdfFileName, setPdfFileName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [inks, setInks] = useState([]);
  const { fabricObjects, pdf, scale } = usePDF();

  useEffect(() => {
    // Check if user uploaded a PDF
    const uploadedName = sessionStorage.getItem('uploadedPDFName');
    
    if (uploadedName) {
      // Try to load from IndexedDB
      const dbRequest = indexedDB.open('PDFViewerDB', 1);
      
      dbRequest.onsuccess = (event) => {
        const db = event.target.result;
        
        if (!db.objectStoreNames.contains('pdfs')) {
          // No stored PDF, use default
          setPdfUrl('/pdf/birlik_test.pdf');
          setPdfFileName('birlik_test.pdf');
          setIsLoading(false);
          return;
        }
        
        const transaction = db.transaction(['pdfs'], 'readonly');
        const store = transaction.objectStore('pdfs');
        const request = store.get('currentPDF');
        
        request.onsuccess = () => {
          const result = request.result;
          if (result && result.file) {
            // Create blob URL from stored file
            const blobUrl = URL.createObjectURL(result.file);
            setPdfUrl(blobUrl);
            setPdfFileName(uploadedName);
          } else {
            // Fallback to default PDF
            setPdfUrl('/pdf/birlik_test.pdf');
            setPdfFileName('birlik_test.pdf');
          }
          setIsLoading(false);
        };
        
        request.onerror = () => {
          // Fallback to default PDF
          setPdfUrl('/pdf/birlik_test.pdf');
          setPdfFileName('birlik_test.pdf');
          setIsLoading(false);
        };
      };
      
      dbRequest.onerror = () => {
        // Fallback to default PDF
        setPdfUrl('/pdf/birlik_test.pdf');
        setPdfFileName('birlik_test.pdf');
        setIsLoading(false);
      };
    } else {
      // Use default PDF
      setPdfUrl('/pdf/birlik_test.pdf');
      setPdfFileName('birlik_test.pdf');
      setIsLoading(false);
    }
    
    // Cleanup function
    return () => {
      // Revoke blob URLs when component unmounts
      if (pdfUrl && pdfUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, []);

  const handlePageUpdated = (pageNumber, oldData, newData) => {
    console.log('Page updated:', pageNumber);
  };

  const handleReady = async () => {
    console.log('PDF is ready');
    // Load annotations from server
    try {
      const response = await fetch('/note/note_4-1-2-1.json');
      const data = await response.json();
      console.log('Annotations loaded:', data);
    } catch (error) {
      console.error('Error loading annotations:', error);
    }
  };

  const handleSavePDF = async () => {
    console.log('Save PDF - pdf:', pdf, 'fabricObjects:', fabricObjects.current);
    
    if (!pdf || !fabricObjects.current || fabricObjects.current.length === 0) {
      alert('PDF not loaded yet');
      return;
    }

    try {
      // Dynamically import jsPDF
      const { jsPDF } = await import('jspdf');
      
      console.log('Processing', pdf.numPages, 'pages...');
      
      let doc = null;
      
      for (let i = 0; i < pdf.numPages; i++) {
        console.log('Getting page', i + 1);
        const page = await pdf.getPage(i + 1);
        const viewport = page.getViewport({ scale: 2.0 }); // Higher resolution for export
        
        // Create canvas for rendering
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        // Render PDF page
        await page.render({
          canvasContext: context,
          viewport: viewport
        }).promise;

        // Get fabric canvas if exists and render it on top
        const fabricObj = fabricObjects.current[i];
        if (fabricObj) {
          // Store current zoom level
          const currentZoom = fabricObj.getZoom();
          
          // Temporarily reset zoom to 1.0 for export
          fabricObj.setZoom(1.0);
          fabricObj.setWidth(viewport.width);
          fabricObj.setHeight(viewport.height);
          fabricObj.renderAll();
          
          // Get fabric canvas as image at correct size
          const fabricCanvas = fabricObj.toDataURL({
            format: 'png',
            multiplier: 2.0,
            width: viewport.width,
            height: viewport.height,
            left: 0,
            top: 0
          });
          
          // Restore zoom level
          fabricObj.setZoom(currentZoom);
          fabricObj.renderAll();
          
          // Draw fabric annotations on top of PDF
          const img = new Image();
          await new Promise((resolve) => {
            img.onload = () => {
              context.drawImage(img, 0, 0, viewport.width, viewport.height);
              resolve();
            };
            img.src = fabricCanvas;
          });
        }

        // Convert to image
        const imgData = canvas.toDataURL('image/jpeg', 1.0);
        
        // Create PDF on first page or add new page
        if (i === 0) {
          doc = new jsPDF({
            orientation: viewport.width > viewport.height ? 'landscape' : 'portrait',
            unit: 'pt',
            format: [viewport.width, viewport.height]
          });
        } else {
          doc.addPage([viewport.width, viewport.height]);
        }
        
        doc.addImage(imgData, 'JPEG', 0, 0, viewport.width, viewport.height);
      }

      // Download PDF
      doc.save('edited-document.pdf');
    } catch (error) {
      console.error('Error saving PDF:', error);
      alert('Error saving PDF: ' + error.message);
    }
  };

  const handleShowAnnotations = () => {
    setShowAnnotations(!showAnnotations);
  };

  const handleShowPdfData = async () => {
    // Save annotations to server
    console.log('Saving PDF data');
  };

  const handleColorToggle = (colorKey) => {
    console.log('Color toggled:', colorKey);
  };

  return (
    <div id="pdf-viewer">
      <nav className="header viewer-toolbar">
        <div className="toolbar-shell">
          <div className="toolbar-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '16px' }}>
            {/* Left: Back button + PDF Name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: '0', flex: '0 1 auto' }}>
              <a href="/" className="back-button" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4B5563', textDecoration: 'none', padding: '6px 12px', borderRadius: '6px', transition: 'all 0.2s', flexShrink: 0 }} onMouseEnter={(e) => { e.currentTarget.style.background = '#F3F4F6'; e.currentTarget.style.color = '#1F2937'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#4B5563'; }}>
                <svg style={{ width: '18px', height: '18px', flexShrink: 0 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span style={{ fontSize: '13px', fontWeight: '500', flexShrink: 0 }}>Geri</span>
              </a>
              <div style={{ width: '1px', height: '20px', background: '#E5E7EB', flexShrink: 0 }}></div>
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#1F2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={pdfFileName}>
                {pdfFileName || 'PDF Viewer'}
              </span>
            </div>

            {/* Center: Zoom Controls */}
            <div style={{ flex: '0 0 auto' }}>
              <ZoomControls />
            </div>

            {/* Right: Toolbar */}
            <div style={{ flex: '0 1 auto', minWidth: '0' }}>
              <Toolbar
                onSavePDF={handleSavePDF}
                onShowAnnotations={handleShowAnnotations}
                onShowPdfData={handleShowPdfData}
              />
            </div>
          </div>
        </div>
      </nav>

      {isLoading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#f9fafb' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <div style={{ position: 'relative', width: '64px', height: '64px' }}>
              <div style={{ position: 'absolute', inset: '0', border: '4px solid #dbeafe', borderRadius: '50%' }}></div>
              <div style={{ position: 'absolute', inset: '0', border: '4px solid #2563eb', borderRadius: '50%', borderTopColor: 'transparent', animation: 'spin 1s linear infinite' }}></div>
            </div>
            <p style={{ fontSize: '18px', fontWeight: '500', color: '#374151' }}>
              PDF yükleniyor...
            </p>
          </div>
        </div>
      ) : (
        <>
          <div id="line-connector-root"></div>

          <div className="container">
            <div className="pdf-content">
              {pdfUrl && (
                <PDFViewer
                  url={pdfUrl}
                  onPageUpdated={handlePageUpdated}
                  onReady={handleReady}
                />
              )}
              <div id="svg"></div>
            </div>
            
            <div className={`annotation-layer ${showAnnotations ? 'show' : ''}`}>
              <ColorLayerControl onColorToggle={handleColorToggle} />
              <AnnotationSidebar 
                visible={showAnnotations} 
                onClose={() => setShowAnnotations(false)} 
              />
            </div>

            <div className={`color-list ${showColorSeparation ? 'show' : ''}`}>
              <ColorSeparation
                inks={inks}
                visible={showColorSeparation}
                onColorChange={(colorKey, isChecked) => {
                  console.log('Color change:', colorKey, isChecked);
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function PDFViewerPage() {
  return (
    <PDFProvider>
      <PDFViewerContent />
    </PDFProvider>
  );
}
