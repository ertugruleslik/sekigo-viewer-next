'use client';

import React, { useState, useRef, useEffect } from 'react';
import { usePDF } from '@/contexts/PDFContext';

const ZoomControls = () => {
  const { scale, zoomIn, zoomOut, setScale, fitToPage, fitToWidth } = usePDF();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleZoomChange = (type) => {
    if (type === '+') {
      zoomIn();
    } else {
      zoomOut();
    }
  };

  const setZoom = (zoomValue) => {
    if (typeof zoomValue === 'number') {
      setScale(zoomValue);
    } else if (zoomValue === 'page') {
      fitToPage();
    } else if (zoomValue === 'width') {
      fitToWidth();
    }
    setIsOpen(false);
  };

  return (
    <div className="zoom-controls">
      <div className="relative" ref={dropdownRef}>
        <button
          className="tool-button"
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          data-tooltip="Yakınlaştırma"
          aria-label="Yakınlaştırma seçenekleri"
        >
          <i className="fa fa-search"></i>
        </button>
        {isOpen && (
          <div className="absolute top-full mt-1 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 min-w-[140px] z-50">
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom('page')}>
              Fit to Page
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom('width')}>
              Fit to Width
            </button>
            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom(0.10)}>
              10%
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom(0.75)}>
              75%
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom(1.0)}>
              100%
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom(1.25)}>
              125%
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom(1.5)}>
              150%
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom(2.0)}>
              200%
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom(4.0)}>
              400%
            </button>
            <button className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" onClick={() => setZoom(6.0)}>
              600%
            </button>
          </div>
        )}
      </div>
      <button
        className="tool-button"
        onClick={() => handleZoomChange('+')}
        data-tooltip="Yakınlaştır"
        aria-label="Yakınlaştır"
      >
        <i className="fa fa-plus"></i>
      </button>
      <button
        className="tool-button"
        onClick={() => handleZoomChange('-')}
        data-tooltip="Uzaklaştır"
        aria-label="Uzaklaştır"
      >
        <i className="fa fa-minus"></i>
      </button>
      <span className="scale-pill">{Math.round(scale * 100)}%</span>
    </div>
  );
};

export default ZoomControls;
