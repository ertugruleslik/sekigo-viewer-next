'use client';

import React, { useState, useEffect } from 'react';
import { usePDF } from '@/contexts/PDFContext';
import { typeFormat, formatAnnotationDate } from '@/lib/utils/annotationUtils';

const AnnotationSidebar = ({ visible, onClose }) => {
  const { serializePdf, fabricObjects, fabricObjectsData, activeCanvas } = usePDF();
  const [annotations, setAnnotations] = useState([]);
  const [totalAnnotations, setTotalAnnotations] = useState(0);
  const [selectedAnnotation, setSelectedAnnotation] = useState(null);

  useEffect(() => {
    if (visible) {
      loadAnnotations();
    }
  }, [visible, fabricObjects, fabricObjectsData]);

  const loadAnnotations = () => {
    serializePdf((jsonString) => {
      const data = JSON.parse(jsonString);
      const annotationsByPage = [];
      let total = 0;

      data.pages.forEach((page, pageIndex) => {
        if (page.objects && page.objects.length > 0) {
          total += page.objects.length;
          annotationsByPage.push({
            pageNumber: pageIndex + 1,
            annotations: page.objects,
          });
        }
      });

      setAnnotations(annotationsByPage);
      setTotalAnnotations(total);
    });
  };

  const selectAnnotation = (pageIndex, annotationIndex, annotationId, event) => {
    // Prevent any scroll behavior
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const fabricObj = fabricObjects.current[pageIndex];
    if (!fabricObj) return;

    // Remove previous highlight from all canvases
    fabricObjects.current.forEach((obj) => {
      if (obj) {
        obj.getObjects().forEach(item => {
          if (item._isHighlighted) {
            item.set({
              stroke: item._originalStroke,
              strokeWidth: item._originalStrokeWidth,
              shadow: null,
              _isHighlighted: false,
            });
          }
        });
        obj.discardActiveObject();
        obj.renderAll();
      }
    });

    const annotation = fabricObj.getObjects()[annotationIndex];
    if (!annotation) return;

    // Save original stroke
    if (annotation._originalStroke === undefined) {
      annotation._originalStroke = annotation.stroke || '#000000';
      annotation._originalStrokeWidth = annotation.strokeWidth || 1;
    }

    // Highlight with orange border and shadow
    annotation.set({
      stroke: '#ff6b35',
      strokeWidth: 4,
      shadow: {
        color: 'rgba(255, 107, 53, 0.6)',
        blur: 15,
        offsetX: 0,
        offsetY: 0,
      },
      _isHighlighted: true,
    });

    fabricObj.setActiveObject(annotation);
    fabricObj.bringToFront(annotation);
    
    // Get annotation bounds
    const bounds = annotation.getBoundingRect();
    const annotationCenterX = bounds.left + bounds.width / 2;
    const annotationCenterY = bounds.top + bounds.height / 2;
    
    // Get canvas dimensions
    const canvasWidth = fabricObj.width;
    const canvasHeight = fabricObj.height;
    const zoom = fabricObj.getZoom();
    
    // Calculate viewport transform to center annotation
    const vpt = fabricObj.viewportTransform;
    vpt[4] = canvasWidth / 2 - annotationCenterX * zoom;
    vpt[5] = canvasHeight / 2 - annotationCenterY * zoom;
    
    fabricObj.setViewportTransform(vpt);
    fabricObj.renderAll();
    
    setSelectedAnnotation(annotationId);
  };

  if (!visible) return null;

  return (
    <>
      <div className="annotation-layer-title">
        Comments <span className="annotation-length">({totalAnnotations})</span>
      </div>
      <div className="annotation-layer-content">
        {annotations.map((pageData) => (
          <div key={pageData.pageNumber}>
            <div className="annotation-page-number">Page {pageData.pageNumber}</div>
            <ul className="annotation-list">
              {pageData.annotations.map((annotation, index) => (
                <li
                  key={annotation.id || index}
                  data-id={annotation.id}
                  onClick={(e) => selectAnnotation(pageData.pageNumber - 1, index, annotation.id, e)}
                  onMouseDown={(e) => e.preventDefault()}
                  className={`annotation-item ${selectedAnnotation === annotation.id ? 'selected' : ''}`}
                  style={{
                    cursor: 'pointer',
                    backgroundColor: selectedAnnotation === annotation.id ? '#fff3e0' : 'transparent',
                    borderLeft: selectedAnnotation === annotation.id ? '3px solid #ff6b35' : '3px solid transparent',
                    paddingLeft: '8px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <i className={`icon ${typeFormat(annotation.type)}`}></i>
                  <div className="cell-box">
                    <span className="author">{annotation.author || 'Guest'}</span>
                    <span className="date">
                      {annotation.annotationDate ? formatAnnotationDate(annotation.annotationDate) : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
};

export default AnnotationSidebar;
