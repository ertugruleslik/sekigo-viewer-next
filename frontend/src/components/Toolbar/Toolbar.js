'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePDF } from '@/contexts/PDFContext';
import BrushSettings from './BrushSettings';

const SettingsDropdown = ({ clearActivePage }) => {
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

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        className="tool-button"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        data-tooltip="Ayarlar"
        aria-label="Ayarlar"
      >
        <i className="fa fa-cog"></i>
      </button>
      {isOpen && (
        <div className="absolute top-full mt-1 right-0 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 min-w-[140px] z-50">
          <button 
            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" 
            onClick={() => { clearActivePage(); setIsOpen(false); }}
          >
            Clear Page
          </button>
        </div>
      )}
    </div>
  );
};

const Toolbar = ({ onSavePDF, onShowAnnotations, onShowPdfData }) => {
  const {
    enableSelector,
    enablePencil,
    enableAddText,
    enableMeter,
    enableAddArrow,
    enableRectangle,
    clearActivePage,
    activeTool,
  } = usePDF();

  const [showBrushSettings, setShowBrushSettings] = useState(false);
  const brushRef = useRef(null);

  const handleToolClick = (toolFunction, options = {}) => {
    toolFunction();
    if (options.showBrushSettings) {
      setShowBrushSettings(true);
    } else {
      setShowBrushSettings(false);
    }
  };

  const addImage = () => {
    // Will be implemented in the main component
    console.log('Add image clicked');
  };

  useEffect(() => {
    if (activeTool !== 1) {
      setShowBrushSettings(false);
    }
  }, [activeTool]);

  useEffect(() => {
    if (!showBrushSettings) return;
    const handleClickOutside = (event) => {
      if (brushRef.current && !brushRef.current.contains(event.target)) {
        setShowBrushSettings(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showBrushSettings]);

  return (
    <>
      <div className="toolbar-main">
        <div className="toolbar-left" />
        <div className="toolbar-tools">
          <button
            className={`tool-button ${activeTool === 0 ? 'active' : ''}`}
            onClick={() => handleToolClick(enableSelector)}
            data-tooltip="Seçim"
            aria-label="Seçim aracı"
          >
            <i className="fa fa-hand-paper-o"></i>
          </button>
          <div className="tool-popover" ref={brushRef}>
            <button
              className={`tool-button ${activeTool === 1 ? 'active' : ''}`}
              onClick={() => handleToolClick(enablePencil, { showBrushSettings: true })}
              data-tooltip="Çizim"
              aria-label="Çizim aracı"
            >
              <i className="fa fa-pencil"></i>
            </button>
            <div className={`brush-popover ${showBrushSettings ? 'show' : ''}`}>
              <BrushSettings />
            </div>
          </div>
          <button
            className={`tool-button ${activeTool === 2 ? 'active' : ''}`}
            onClick={() => handleToolClick(enableAddText)}
            data-tooltip="Metin"
            aria-label="Metin aracı"
          >
            <i className="fa fa-font"></i>
          </button>
          <button
            className={`tool-button ${activeTool === 5 ? 'active' : ''}`}
            onClick={() => handleToolClick(enableMeter)}
            data-tooltip="Ölçüm"
            aria-label="Ölçüm aracı"
          >
            <i className="fa fa-long-arrow-right"></i>
            <span className="tool-suffix">M</span>
          </button>
          <button
            className={`tool-button ${activeTool === 3 ? 'active' : ''}`}
            onClick={() => handleToolClick(enableAddArrow)}
            data-tooltip="Ok"
            aria-label="Ok aracı"
          >
            <i className="fa fa-long-arrow-right"></i>
          </button>
          <button
            className={`tool-button ${activeTool === 4 ? 'active' : ''}`}
            onClick={() => handleToolClick(enableRectangle)}
            data-tooltip="Dikdörtgen"
            aria-label="Dikdörtgen aracı"
          >
            <i className="fa fa-square-o"></i>
          </button>
          <button
            className="tool-button"
            onClick={addImage}
            data-tooltip="Görsel"
            aria-label="Görsel ekle"
          >
            <i className="fa fa-picture-o"></i>
          </button>
        </div>

        <div className="toolbar-right">
          <button
            className="tool-button"
            onClick={onShowPdfData}
            data-tooltip="Kontrol"
            aria-label="Kontrol"
          >
            <i className="fa fa-check-square"></i>
          </button>
          <button
            className="tool-button"
            onClick={onShowAnnotations}
            data-tooltip="Yorumlar"
            aria-label="Yorumlar"
          >
            <i className="fa fa-comments"></i>
          </button>
          <button
            className="tool-button"
            onClick={onSavePDF}
            data-tooltip="İndir"
            aria-label="İndir"
          >
            <i className="fa fa-download"></i>
          </button>
          <SettingsDropdown clearActivePage={clearActivePage} />
        </div>
      </div>
    </>
  );
};

export default Toolbar;
