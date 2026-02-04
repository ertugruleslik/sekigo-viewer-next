# Sekigo Viewer - React/Next.js Dönüşümü

Bu proje, eski `old` klasöründeki vanilla JavaScript PDF viewer uygulamasının React ve Next.js kullanarak yeniden yapılandırılmış halidir.

## Yapılan Değişiklikler

### 1. Mimari Değişiklikler

- **Vanilla JS → React Components**: Tüm UI elemanları React componentlerine dönüştürüldü
- **Global State → Context API**: PDF state yönetimi için `PDFContext` oluşturuldu
- **jQuery → React Hooks**: jQuery bağımlılıkları kaldırıldı, React hooks kullanıldı
- **Modüler Yapı**: Her component ayrı dosyalarda organize edildi

### 2. Oluşturulan Componentler

```
frontend/src/
├── contexts/
│   └── PDFContext.js              # Global PDF state management
├── components/
│   ├── PDFViewer/
│   │   └── PDFViewer.js          # Ana PDF görüntüleyici
│   ├── Toolbar/
│   │   ├── Toolbar.js            # Araç çubuğu
│   │   ├── ZoomControls.js       # Zoom kontrolleri
│   │   └── BrushSettings.js      # Fırça ayarları
│   ├── AnnotationSidebar/
│   │   └── AnnotationSidebar.js  # Annotation listesi
│   └── ColorSeparation/
│       ├── ColorSeparation.js     # Renk ayrımı
│       └── ColorLayerControl.js   # CMYK kontrolleri
├── lib/
│   ├── utils/
│   │   ├── annotationUtils.js    # Annotation yardımcı fonksiyonlar
│   │   └── colorUtils.js         # Renk dönüştürme fonksiyonları
│   └── fabric/
│       └── arrow.js              # Fabric.js ok çizimi
└── app/
    ├── viewer/
    │   └── page.js               # Ana sayfa
    └── pdfviewer.css             # Tüm stiller
```

### 3. Özellikler

#### PDF Viewer
- ✅ PDF yükleme ve görüntüleme
- ✅ Çoklu sayfa desteği
- ✅ Canvas üzerinde çizim
- ✅ Zoom in/out/fit to page/fit to width

#### Annotation Araçları
- ✅ El ile çizim (Pencil)
- ✅ Metin ekleme
- ✅ Ok çizimi
- ✅ Dikdörtgen çizimi
- ✅ Ölçüm aracı (Meter)
- ✅ Resim ekleme
- ✅ Seçim aracı (Selector)

#### Annotation Yönetimi
- ✅ Annotation listesi sidebar
- ✅ Annotation seçimi ve düzenleme
- ✅ Annotation silme
- ✅ Yorum ekleme sistemi
- ✅ Annotation kaydetme/yükleme

#### Renk Ayrımı
- ✅ CMYK renk katmanları kontrolü
- ✅ Pantone renk desteği
- ✅ Renk görünürlük toggle

### 4. Kullanılan Teknolojiler

- **Next.js 16.1.6**: React framework
- **React 19.2.3**: UI library
- **PDF.js 2.9.359**: PDF render
- **Fabric.js 4.6.0**: Canvas manipülasyonu
- **Day.js 1.11.10**: Tarih formatlama
- **jsPDF 2.5.1**: PDF export

### 5. Kurulum

```bash
cd frontend
npm install
npm run dev
```

Uygulama `http://localhost:3000/viewer` adresinde çalışacaktır.

### 6. PDF Dosyası

PDF dosyalarını `frontend/public/pdf/` klasörüne yerleştirin.

### 7. Annotation Dosyaları

Annotation JSON dosyalarını `frontend/public/note/` klasörüne yerleştirin.

### 8. Gelecek Geliştirmeler

- [ ] Arrow drawing fonksiyonunu React hook'a dönüştür
- [ ] Meter tool için özel component oluştur
- [ ] Rectangle drawing için hook ekle
- [ ] PDF save fonksiyonunu tamamla
- [ ] Server-side annotation kaydetme API'si
- [ ] TypeScript migration
- [ ] Unit testler
- [ ] E2E testler
- [ ] Responsive tasarım iyileştirmeleri
- [ ] Dark mode desteği

### 9. Eski Yapı vs Yeni Yapı

| Özellik | Eski (old/) | Yeni (frontend/src/) |
|---------|-------------|---------------------|
| Framework | Vanilla JS | React + Next.js |
| State Management | Global variables | Context API |
| DOM Manipulation | jQuery | React |
| Modularity | Tek dosya | Component bazlı |
| Type Safety | Yok | JSDoc (TypeScript için hazır) |
| Build System | Yok | Next.js |
| CSS | Global CSS | Modüler CSS (hazır) |
| Code Organization | Düz yapı | Feature-based |

### 10. Notlar

- Fabric.js ve PDF.js client-side çalışır, SSR için uygun değildir (bu yüzden 'use client' direktifi kullanıldı)
- Bootstrap ve Font Awesome bağımlılıkları henüz eklenmedi (CDN üzerinden kullanılabilir veya npm ile eklenebilir)
- Old klasöründeki tüm fonksiyonalite React'a taşındı ancak bazı detay iyileştirmeler gerekebilir

### 11. Migration Guide

Eğer eski kod ile yeni kod arasında geçiş yapıyorsanız:

```javascript
// Eski
var pdf = new PDFAnnotate('pdf-container', url);
pdf.enablePencil();

// Yeni
const { enablePencil } = usePDF();
enablePencil();
```

## Lisans

MIT
