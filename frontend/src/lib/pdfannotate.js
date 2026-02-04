fabric.Object.prototype.initialize = (function(originalFn) {
  return function(...args) {
    originalFn.call(this, ...args);
    if (!this.annotationDate) {
      this.annotationDate = dayjs().format('MM-DD-YYYY HH:mm Z');
      this.author = sessionStorage.getItem('user') || 'Guest';
      this.id = Math.floor(100000 + Math.random() * 900000);
    }

    if (!this.comments) {
      this.comments = [];
    }

    this.on('selected', () => {
      pdf.drawConnector();
    });

    this.on('deselected', () => {
      console.log('aa')
      console.log(this)
      pdf.removeLineConnector();
      //$('.annotation-list li').removeClass('select');
    });

    this.on('moved', () => {
      pdf.drawConnector();
    });
  };
})(fabric.Object.prototype.initialize);

var PDFAnnotate = function(container_id, url, options = {}) {
  this.pdf = null;
  this.number_of_pages = 0;
  this.pages_rendered = 0;
  this.active_tool = 0; // 1 - Free hand, 2 - Text, 3 - Arrow, 4 - Rectangle
  this.fabricObjects = []; // fabric.Canvas instances
  this.fabricObjectsData = []; // JSON data for fabric.Canvas instances
  this.color = '#212121';
  this.borderColor = '#000000';
  this.borderSize = 1;
  this.font_size = 16;
  this.active_canvas = 0;
  this.container_id = container_id;
  this.url = url;
  this.pageImageCompression = options.pageImageCompression ? options.pageImageCompression.toUpperCase() : 'NONE';
  this.textBoxText = 'Sample Text';
  this.format;
  this.orientation;
  this.scale = options.scale ? options.scale : 1.3;
  this.background;
  this.inksColor;
  var inst = this;

  var loadingTask = pdfjsLib.getDocument(this.url);
  loadingTask.promise.then(
      function(pdf) {
        /*pdf.getMetadata().then((data) => {
          const parser = new XMLParser();
          var result = parser.parse(data.metadata._data);
          console.log(result);

          const inks = result["x:xmpmeta"]["rdf:RDF"]["rdf:Description"]["egGr:inks"]["rdf:Seq"]["rdf:li"];
          this.inksColor = inksToRgb(inks);

          console.log(inksToRgb(inks))

          colorSeperationTemplate(inks);
        })*/

        inst.pdf = pdf;
        inst.number_of_pages = pdf.numPages;

        for (var i = 1; i <= pdf.numPages; i++) {
          pdf.getPage(i).then(function(page) {
            if (typeof inst.format === 'undefined' || typeof inst.orientation === 'undefined') {
              var originalViewport = page.getViewport({ scale: 1 });

              inst.format = [originalViewport.width, originalViewport.height];
              inst.orientation = originalViewport.width > originalViewport.height ? 'landscape' : 'portrait';
            }

            let pdfContentWidth = $('.pdf-content').innerWidth();

            /*if(originalViewport.width > pdfContentWidth) {
              inst.scale = pdfContentWidth / originalViewport.width - 0.1
            }*/

            console.log('pdfContentWidth : ', pdfContentWidth);
            console.log('originalViewport : ', originalViewport.width);

            scaleResult();

            var viewport = page.getViewport({ scale: inst.scale });
            var canvasId = 'page-' + page.pageNumber + '-canvas';
            var existingCanvas = document.getElementById(canvasId);

            if (existingCanvas) {
              console.log('2')
              inst.renderPage(page, inst.scale, existingCanvas).then(function() {
                inst.pages_rendered++;
                if (inst.pages_rendered === inst.number_of_pages) inst.initFabric();
              });
            } else {
              var canvas = document.createElement('canvas');
              canvas.id = canvasId;
              canvas.className = 'pdf-canvas';
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              document.getElementById(inst.container_id).appendChild(canvas);

              inst.renderPage(page, inst.scale, canvas).then(function() {
                console.log('yyy')
                inst.pages_rendered++;
                if (inst.pages_rendered === inst.number_of_pages) inst.initFabric();
                var context = canvas.getContext('2d');
                initializeColorLayerControl(context, canvas);

              });
            }

            analyzeColors(inst);

            console.log('AASDASD', viewport.scale)

            const pdfWidthMM = viewport.width;  // Bu genişlik, PDF'in kendi birimlerinde (piksel cinsinden olabilir)
            const pdfHeightMM = viewport.height;


            console.log(pdfWidthMM)
            console.log(pdfHeightMM)

            const dpi = 96;  // Standart ekran dpi değeri
            const mmPerInch = 25.4;
            const pixelsPerMM = (dpi * 0.3744094982303773) / mmPerInch;


            const pdfRealWidthMM = pdfWidthMM / pixelsPerMM;
            const pdfRealHeightMM = pdfHeightMM / pixelsPerMM;


            console.log(pdfRealWidthMM)





                // Viewport'u oluşturun, burada ölçekleme faktörünü kullanabilirsiniz
                var scale = 1; // Bu değeri ihtiyacınıza göre değiştirin
                var viewport = page.getViewport({ scale: scale });

                // Sayfanın orijinal genişlik ve yüksekliğini alalım (pt cinsinden)
                var originalWidth = page.view[2] - page.view[0]; // Genişlik
                var originalHeight = page.view[3] - page.view[1]; // Yükseklik

                // Viewport genişliği ve yüksekliği (render edilmiş boyutlar, px cinsinden)
                var renderedWidth = viewport.width;
                var renderedHeight = viewport.height;

                // Orijinal boyutları ve render edilmiş boyutları karşılaştıralım
                console.log('Orijinal Genişlik (pt):', originalWidth);
                console.log('Orijinal Yükseklik (pt):', originalHeight);
                console.log('Render Edilen Genişlik (px):', renderedWidth);
                console.log('Render Edilen Yükseklik (px):', renderedHeight);

                // Render edilmiş boyutun orijinal boyuta oranı
                var widthRatio = renderedWidth / originalWidth;
                var heightRatio = renderedHeight / originalHeight;

                console.log('Genişlik Ölçeği:', widthRatio);
                console.log('Yükseklik Ölçeği:', heightRatio);




          });
        }
      },
      function(reason) {
        console.error(reason);
      }
  );

  let screenWidthPx = window.screen.width;
  let screenHeightPx = window.screen.height;

  let diagonalPx = Math.sqrt(Math.pow(screenWidthPx, 2) + Math.pow(screenHeightPx, 2));

  console.log("Ekran Diyagonal Uzunluğu (pixel cinsinden):", diagonalPx);

  calculatePPI(screenWidthPx, screenHeightPx, diagonalPx)

  function calculatePPI(widthPixels, heightPixels, diagonalInInches) {
    // PPI (Pixels Per Inch) hesaplaması
    return Math.sqrt(Math.pow(widthPixels, 2) + Math.pow(heightPixels, 2)) / diagonalInInches;
  }

  function scaleResult() {
    document.querySelectorAll('.scale')[0].innerHTML = inst.scale
  }


  this.initFabric = function() {
    var inst = this;
    var canvases = $('#' + inst.container_id + ' canvas.pdf-canvas');

    // Clear previous fabric objects if any
    inst.fabricObjects.forEach(function(fabricObj) {
      fabricObj.dispose();
    });
    inst.fabricObjects = [];

    //console.log(canvases)
    canvases.each(function(index, el) {
      //console.log(el)
      var background = el.toDataURL('image/png');
      //console.log(background)
      var fabricObj = new fabric.Canvas(el.id, {
        freeDrawingBrush: {
          width: 1,
          color: inst.color,
        },
      });
      inst.fabricObjects.push(fabricObj);

      if (inst.fabricObjectsData[index]) {
        console.log('3')
        fabricObj.loadFromJSON(inst.fabricObjectsData[index], fabricObj.renderAll.bind(fabricObj));
      }

      if (typeof options.onPageUpdated === 'function') {
        // TODO: Neden var ?
        fabricObj.on('object:added', function() {
          var oldValue = Object.assign({}, inst.fabricObjectsData[index]);
          inst.fabricObjectsData[index] = fabricObj.toJSON();
          options.onPageUpdated(index + 1, oldValue, inst.fabricObjectsData[index]);
          console.log('7')
          annoTemplate();
        });
      }

      console.log('--4--initFabric--')
      if(!inst.background){
        inst.background = background;
      }
      fabricObj.setBackgroundImage(background, fabricObj.renderAll.bind(fabricObj));
      $(fabricObj.upperCanvasEl).click(function(event) {
        inst.active_canvas = index;
        inst.fabricClickHandler(event, fabricObj);
      });
      fabricObj.on('after:render', function() {
        inst.fabricObjectsData[index] = fabricObj.toJSON();
        fabricObj.off('after:render');
      });

      if (index === canvases.length - 1 && typeof options.ready === 'function') {
        console.log(inst.url)
        options.ready();
      }
    });
  };

  PDFAnnotate.prototype.renderPage = function(page, scale, canvas) {
    console.log('8')
    var viewport = page.getViewport({ scale: scale });
    var context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    var renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    return page.render(renderContext).promise;
  };

  PDFAnnotate.prototype.redrawPages = function() {
    console.log('1')
    let inst = this;
    inst.pages_rendered = 0;

    for (var i = 1; i <= inst.number_of_pages; i++) {
      inst.pdf.getPage(i).then(function(page) {
        var canvasId = 'page-' + page.pageNumber + '-canvas';
        var canvas = document.getElementById(canvasId);
        if (canvas) {
          inst.renderPage(page, inst.scale, canvas).then(function() {
            inst.pages_rendered++;
            if (inst.pages_rendered === inst.number_of_pages) inst.initFabric();
          });
        }
      });
    }
  };

  PDFAnnotate.prototype.zoomIn = function() {
    var inst = this;
    var oldScale = inst.scale;
    inst.scale = Math.min(inst.scale + 0.2, 3.0); // Maksimum ölçek 3.0
    inst.updateAnnotationScale(oldScale);
    inst.redrawPages();
    scaleResult();
  };

  PDFAnnotate.prototype.zoomOut = function() {
    var inst = this;
    var oldScale = inst.scale;
    inst.scale = Math.max(inst.scale - 0.2, 0.2); // Minimum ölçek 0.1
    inst.updateAnnotationScale(oldScale);
    inst.redrawPages();
    scaleResult();
  };

  PDFAnnotate.prototype.resetZoom = function() {
    var inst = this;
    var oldScale = inst.scale;
    inst.scale = 1.3; // Varsayılan ölçek
    inst.updateAnnotationScale(oldScale);
    inst.redrawPages();
  };

  PDFAnnotate.prototype.setZoom = function(scale) {
    var inst = this;
    var oldScale = inst.scale;
    inst.scale = scale;
    inst.updateAnnotationScale(oldScale);
    inst.redrawPages();
    scaleResult();
  };

  PDFAnnotate.prototype.fitToPage = function() {
    var inst = this;
    var container = document.getElementById(inst.container_id);
    var canvas = container.querySelector('canvas');
    if (canvas) {
      var page = canvas.getContext('2d').canvas;
      var scaleX = container.clientWidth / page.width;
      var scaleY = container.clientHeight / page.height;
      var oldScale = inst.scale;
      inst.scale = Math.min(scaleX, scaleY);
      inst.updateAnnotationScale(oldScale);
      inst.redrawPages();
    }
  };

  PDFAnnotate.prototype.fitToWidth = function() {
    var inst = this;
    var container = document.getElementById(inst.container_id);
    var canvas = container.querySelector('canvas');
    if (canvas) {
      var page = canvas.getContext('2d').canvas;
      var oldScale = inst.scale;
      inst.scale = container.clientWidth / page.width;
      inst.updateAnnotationScale(oldScale);
      inst.redrawPages();
    }
  };

  PDFAnnotate.prototype.resultAnnotationScale = function(oldScale) {
    var inst = this;
    var scaleFactor = inst.scale / oldScale;
    //console.log('------------->', scaleFactor)
    inst.fabricObjects.forEach(function(fabricObj, index) {
      var activeObject = fabricObj.getActiveObject();
      var objects = fabricObj.getObjects();

      var activeObject = fabricObj.getActiveObject();

      if (activeObject) {
        fabricObj.discardActiveObject().renderAll();
      }

      console.log(activeObject.type)

      objects.forEach(function(obj) {
        // Nesnenin global pozisyonunu ve boyutunu al
        var boundingRect = obj.getCoords();
        var realLeft = obj.getPointByOrigin('left', 'top').x;


        //console.log(obj.getCenterPoint())
        //console.log(boundingRect)
        //console.log('realLeft', realLeft)

      });

      //console.log(objects[1].left)

    });
  };

  PDFAnnotate.prototype.updateAnnotationScale = function(oldScale) {
    var inst = this;
    var scaleFactor = inst.scale / oldScale;

    //console.log('------------->', scaleFactor)

    //console.log(inst.fabricObjects)

    inst.fabricObjects.forEach(function(fabricObj, index) {
      let objects = fabricObj.getObjects();
      let activeObj = fabricObj.getActiveObject();
      if (activeObj) {
        fabricObj.discardActiveObject().renderAll();
      }

      objects.forEach(function(obj) {
        obj.scaleX *= scaleFactor;
        obj.scaleY *= scaleFactor;
        obj.left *= scaleFactor;
        obj.top *= scaleFactor;
        obj.setCoords();
      });
      fabricObj.renderAll();
      inst.fabricObjectsData[index] = fabricObj.toJSON(); // Save the new scaled state
    });
  };

  this.fabricClickHandler = function(event, fabricObj) {
    var inst = this;
    var toolObj;

    if (inst.active_tool == 2) {
      toolObj = new fabric.IText(inst.textBoxText, {
        left: event.clientX - fabricObj.upperCanvasEl.getBoundingClientRect().left,
        top: event.clientY - fabricObj.upperCanvasEl.getBoundingClientRect().top,
        fill: inst.color,
        fontSize: inst.font_size,
        selectable: true,
      });
    } else if (inst.active_tool == 5) {
      toolObj = new fabric.Circle({
        left: event.clientX - fabricObj.upperCanvasEl.getBoundingClientRect().left,
        top: event.clientY - fabricObj.upperCanvasEl.getBoundingClientRect().top,
        radius: 10,
        fill: inst.color,
        stroke: inst.borderColor,
        strokeWidth: inst.borderSize,
      });
    } else if (inst.active_tool == 6) {
      toolObj = new fabric.Line([50, 50, 250, 50], {
        left: event.clientX - fabricObj.upperCanvasEl.getBoundingClientRect().left,
        top: event.clientY - fabricObj.upperCanvasEl.getBoundingClientRect().top,
        stroke: 'black',
        strokeWidth: 2,
        strokeDashArray: [5, 2],
      });
    }

    if (toolObj) {
      fabricObj.add(toolObj);
      inst.active_tool = 0;
    }
  };
};

PDFAnnotate.prototype.addCommentToAnnotation = function (annotation, commentText) {
  if (annotation && commentText) {
    annotation.comments.push({
      text: commentText,
      date: dayjs().format('MM-DD-YYYY HH:mm Z'),
      author: sessionStorage.getItem('user') || 'Guest'
    });
  }
}

PDFAnnotate.prototype.enableSelector = function () {
  var inst = this;
  inst.active_tool = 0;
  if (inst.fabricObjects.length > 0) {
    $.each(inst.fabricObjects, function (index, fabricObj) {
      fabricObj.isDrawingMode = false;
    });
  }
};

PDFAnnotate.prototype.enablePencil = function () {
  var inst = this;
  inst.active_tool = 1;
  if (inst.fabricObjects.length > 0) {
    $.each(inst.fabricObjects, function (index, fabricObj) {
      console.log(fabricObj)
      fabricObj.isDrawingMode = true;
    });
  }
};

PDFAnnotate.prototype.enableAddText = function (text) {
  var inst = this;
  inst.active_tool = 2;
  if (typeof text === 'string') {
    inst.textBoxText = text;
  }

  if (inst.fabricObjects.length > 0) {
    $.each(inst.fabricObjects, function (index, fabricObj) {
      fabricObj.isDrawingMode = false;
    });
  }
};

PDFAnnotate.prototype.enableRectangle = function () {
  let inst = this;
  inst.active_tool = 4;
  if (inst.fabricObjects.length > 0) {
    $.each(inst.fabricObjects, function (index, fabricObj) {
      fabricObj.isDrawingMode = false;

      fabricObj.off('mouse:down');
      fabricObj.off('mouse:move');
      fabricObj.off('mouse:up');

      var isMouseDown = false;
      var origX, origY;
      var rect;

      fabricObj.on('mouse:down', function (options) {
        if (inst.active_tool !== 4) return;
        isMouseDown = true;
        var pointer = fabricObj.getPointer(options.e);
        origX = pointer.x;
        origY = pointer.y;

        rect = new fabric.Rect({
          left: origX,
          top: origY,
          width: 0,
          height: 0,
          fill: inst.color,
          stroke: inst.borderColor,
          strokeWidth: inst.borderSize,
          selectable: true,
        });

        fabricObj.add(rect);
      });

      fabricObj.on('mouse:move', function (options) {
        if (!isMouseDown) return;
        var pointer = fabricObj.getPointer(options.e);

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

      fabricObj.on('mouse:up', function () {
        isMouseDown = false;
        inst.active_tool = 0;
      });
    });
  }
};

PDFAnnotate.prototype.enableMeter = function () {
  let inst = this;
  inst.active_tool = 5; // Ok aracı için bir ID
  if (inst.fabricObjects.length > 0) {
    $.each(inst.fabricObjects, function (index, fabricObj) {
      fabricObj.isDrawingMode = false;

      fabricObj.off('mouse:down');
      fabricObj.off('mouse:move');
      fabricObj.off('mouse:up');

      var isMouseDown = false;
      var origX, origY;
      var arrow, previewLine, arrowHeadStart, arrowHeadEnd, distanceText;
      var group;
      var pixelsPerMM = getPixelsPerMM(inst.scale); // Piksel başına mm

      fabricObj.on('mouse:down', function (options) {
        if (inst.active_tool !== 5) return;
        isMouseDown = true;
        var pointer = fabricObj.getPointer(options.e);
        origX = pointer.x;
        origY = pointer.y;

        var points = [origX, origY, origX, origY];
        // Ön izleme çizgisi oluştur
        previewLine = new fabric.Line(points, {
          stroke: inst.color,
          strokeWidth: inst.borderSize || 2,
          selectable: false, // Çizim sırasında seçilemez
          evented: false,
        });

        fabricObj.add(previewLine);
      });

      fabricObj.on('mouse:move', function (options) {
        if (!isMouseDown) return;
        var pointer = fabricObj.getPointer(options.e);

        if (previewLine) {
          // Ön izleme çizgisini güncelle
          previewLine.set({
            x2: pointer.x,
            y2: pointer.y,
          });

          fabricObj.renderAll();
        }
      });

      fabricObj.on('mouse:up', function (options) {
        if (!isMouseDown) return;
        isMouseDown = false;

        var pointer = fabricObj.getPointer(options.e);
        var endX = pointer.x;
        var endY = pointer.y;

        // Ön izleme çizgisini kaldır
        fabricObj.remove(previewLine);

        // Mesafeyi hesapla (mm cinsinden)
        var distanceInMM = calculateDistanceInMM({ x: origX, y: origY }, { x: endX, y: endY }, pixelsPerMM).toFixed(2) + ' mm';

        // Ok başlarını ekle
        var angleStart = Math.atan2(origY - endY, origX - endX) * (180 / Math.PI) + 90; // Başlangıç ok yönü
        var angleEnd = Math.atan2(endY - origY, endX - origX) * (180 / Math.PI) + 90; // Bitiş ok yönü

        arrowHeadStart = new fabric.Triangle({
          left: origX,
          top: origY,
          originX: 'center',
          originY: 'center',
          angle: angleStart, // Başlangıç ok yönünü düzelt
          width: 10,
          height: 15,
          fill: inst.color,
          selectable: false,
          evented: false,
        });

        arrowHeadEnd = new fabric.Triangle({
          left: endX,
          top: endY,
          originX: 'center',
          originY: 'center',
          angle: angleEnd, // Bitiş ok yönünü düzelt
          width: 10,
          height: 15,
          fill: inst.color,
          selectable: false,
          evented: false,
        });

        // Mesafe metnini ekle
        distanceText = new fabric.Text(distanceInMM, {
          left: (origX + endX) / 2,
          top: (origY + endY) / 2 + 10, // Oku biraz aşağı yerleştir
          fontSize: 14,
          fill: 'red',
          selectable: false,
          evented: false,
        });

        // Gerçek çizgiyi oluştur
        var points = [origX, origY, endX, endY];
        arrow = new fabric.Line(points, {
          stroke: inst.color,
          strokeWidth: inst.borderSize || 2,
          selectable: false, // Grup içinde olacak
          evented: false,
        });

        // Tüm objeleri gruplandır ve canvas'a ekle
        group = new fabric.Group([arrow, arrowHeadStart, arrowHeadEnd, distanceText], {
          selectable: true, // Grup olarak seçilebilir
          evented: true,
        });

        fabricObj.add(group);
        fabricObj.renderAll();

        inst.active_tool = 0; // Aracı sıfırla
      });
    });
  }
};


// Piksel başına mm hesaplama fonksiyonu
function getPixelsPerMM(scale) {
  const dpi = 96; // Standart DPI
  const mmPerInch = 25.4;
  const pixelsPerInch = dpi * scale; // PDF'in ölçek faktörüyle çarpıyoruz
  let mmPx = 2.835;
  return mmPx * scale;
}

// İki nokta arasındaki mesafeyi mm cinsinden hesaplama
function calculateDistanceInMM(p1, p2, pixelsPerMM) {
  var dx = p2.x - p1.x;
  var dy = p2.y - p1.y;
  var distanceInPixels = Math.sqrt(dx * dx + dy * dy);
  return distanceInPixels / pixelsPerMM;
}


PDFAnnotate.prototype.enableAddArrow = function (onDrawnCallback = null) {
  var inst = this;
  inst.active_tool = 3;
  if (inst.fabricObjects.length > 0) {
    $.each(inst.fabricObjects, function (index, fabricObj) {
      fabricObj.isDrawingMode = false;
      new Arrow(fabricObj, inst.color, function () {
        inst.active_tool = 0;
        if (typeof onDrawnCallback === 'function') {
          onDrawnCallback();
        }
      });
    });
  }
};

PDFAnnotate.prototype.addImageToCanvas = function () {
  var inst = this;
  var fabricObj = inst.fabricObjects[inst.active_canvas];

  if (fabricObj) {
    var inputElement = document.createElement('input');
    inputElement.type = 'file';
    inputElement.accept = '.jpg,.jpeg,.png,.PNG,.JPG,.JPEG';
    inputElement.onchange = function () {
      var reader = new FileReader();
      reader.addEventListener(
        'load',
        function () {
          inputElement.remove();
          var image = new Image();
          image.onload = function () {
            fabricObj.add(new fabric.Image(image));
          };
          image.src = this.result;
        },
        false
      );
      reader.readAsDataURL(inputElement.files[0]);
    };
    document.getElementsByTagName('body')[0].appendChild(inputElement);
    inputElement.click();
  }
};

PDFAnnotate.prototype.deleteSelectedObject = function () {
  let inst = this;
  let activeObject = inst.fabricObjects[inst.active_canvas].getActiveObject();
  if (activeObject) {
    inst.fabricObjects[inst.active_canvas].remove(activeObject);
  }
};

PDFAnnotate.prototype.selectItem = function (i, element) {
  $('.annotation-list li').removeClass('select');
  $(element).addClass('select');

  let fabricObj = this.fabricObjects[this.active_canvas];
  let annotation = fabricObj.getObjects()[i]

  if (annotation) {
    fabricObj.setActiveObject(annotation);
    fabricObj.renderAll();
  }
  this.drawConnector();
};

PDFAnnotate.prototype.drawConnector = function() {
  if (!$('.annotation-layer').is(':visible')) return true;
  let activeObjects = this.fabricObjects[this.active_canvas].getActiveObjects();
  if (activeObjects.length > 1) return true;

  let annotation = activeObjects[0];
  var annotationElement = $(`.annotation-layer-content [data-id=${annotation.id}]`);
  var pdfContainer = $('#pdf-container').offset();
  var annotationPos = annotationElement.offset();

  $('#line-connector-root').hide().removeClass('active').empty();

  // Annotation pozisyonunu hesapla (PDF içindeki koordinatlar)
  var annotationCoords = annotation.getBoundingRect();
  var annotationCenterX = annotationCoords.left + annotationCoords.width + pdfContainer.left + 20;
  var annotationCenterY = annotationCoords.top + annotationCoords.height / 2 + pdfContainer.top;

  // Annotation element pozisyonu (sağ paneldeki liste)
  var elementCenterX = annotationPos.left;
  var elementCenterY = annotationPos.top;

  // İlk yatay çizgi (PDF annotation merkezinden sağa doğru)
  var horizontalLine1Width = Math.abs(annotationCenterX - elementCenterX) / 2;
  var horizontalLine1 = $('<div class="horizontalLine"><div class="arrowHead"></div></div>').css({
    width: horizontalLine1Width,
    top: annotationCenterY,
    left: Math.min(annotationCenterX, elementCenterX)
  });

  // Dikey çizgi (annotation element merkezine kadar)
  var verticalLineHeight = Math.abs(annotationCenterY - elementCenterY);
  var verticalLine = $('<div class="verticalLine"></div>').css({
    height: verticalLineHeight,
    top: Math.min(annotationCenterY, elementCenterY),
    left: Math.min(annotationCenterX, elementCenterX) + horizontalLine1Width
  });

  // İkinci yatay çizgi (annotation element merkezinden sağa doğru)
  var horizontalLine2Width = Math.abs(annotationCenterX - elementCenterX) / 2;
  var horizontalLine2 = $('<div class="horizontalLine"></div>').css({
    width: horizontalLine2Width,
    top: elementCenterY,
    left: Math.min(annotationCenterX, elementCenterX) + horizontalLine1Width
  });

  $('#line-connector-root').show().addClass('active').append(horizontalLine1, verticalLine, horizontalLine2);
};


PDFAnnotate.prototype.savePdf = function (fileName) {
  var inst = this;
  var format = inst.format || 'a4';
  var orientation = inst.orientation || 'portrait';
  if (!inst.fabricObjects.length) return;
  var doc = new jspdf.jsPDF({ format, orientation });
  if (typeof fileName === 'undefined') {
    fileName = `${new Date().getTime()}.pdf`;
  }

  inst.fabricObjects.forEach(function (fabricObj, index) {
    if (index != 0) {
      doc.addPage(format, orientation);
      doc.setPage(index + 1);
    }
    doc.addImage(
      fabricObj.toDataURL({
        format: 'png',
      }),
      inst.pageImageCompression == 'NONE' ? 'PNG' : 'JPEG',
      0,
      0,
      doc.internal.pageSize.getWidth(),
      doc.internal.pageSize.getHeight(),
      `page-${parseInt(index + 1)}`,
      ['FAST', 'MEDIUM', 'SLOW'].indexOf(inst.pageImageCompression) >= 0 ?
        inst.pageImageCompression :
        undefined
    );
    if (index === inst.fabricObjects.length - 1) {
      doc.save(fileName);
    }
  });
};

PDFAnnotate.prototype.setBrushSize = function (size) {
  var inst = this;
  $.each(inst.fabricObjects, function (index, fabricObj) {
    fabricObj.freeDrawingBrush.width = parseInt(size, 10) || 1;
  });
};

PDFAnnotate.prototype.setColor = function (color) {
  var inst = this;
  inst.color = color;
  $.each(inst.fabricObjects, function (index, fabricObj) {
    fabricObj.freeDrawingBrush.color = color;
  });
};

PDFAnnotate.prototype.setBorderColor = function (color) {
  var inst = this;
  inst.borderColor = color;
};

PDFAnnotate.prototype.setFontSize = function (size) {
  this.font_size = size;
};

PDFAnnotate.prototype.setBorderSize = function (size) {
  this.borderSize = size;
};

PDFAnnotate.prototype.clearActivePage = function () {
  var inst = this;
  var fabricObj = inst.fabricObjects[inst.active_canvas];
  var bg = fabricObj.backgroundImage;
  console.log(bg)
  if (confirm('Are you sure?')) {
    fabricObj.clear();
    fabricObj.setBackgroundImage(bg, fabricObj.renderAll.bind(fabricObj));
  }
};

PDFAnnotate.prototype.serializePdf = function (callback) {
  var inst = this;
  var pageAnnotations = [];
  //console.log(inst.fabricObjects)
  //console.log('--serializePdf--')
  inst.fabricObjects.forEach(function (fabricObject) {
    var annotationsWithDate = fabricObject.toJSON(['annotationDate', 'id', 'author']);
    delete annotationsWithDate.backgroundImage

    pageAnnotations.push(annotationsWithDate);
    if (pageAnnotations.length === inst.fabricObjects.length) {
      let data = {
        page_setup: {
          format: inst.format,
          orientation: inst.orientation,
          scale: inst.scale
        },
        pages: pageAnnotations,
      };
      callback(JSON.stringify(data));
    }
  });
};

PDFAnnotate.prototype.loadFromJSON = function (jsonData) {
  console.log('---loadFromJSON---')
  var inst = this;
  var { page_setup, pages } = jsonData;
  if (typeof pages === 'undefined') {
    pages = jsonData;
  }
  if (
    typeof page_setup === 'object' &&
    typeof page_setup.format === 'string' &&
    typeof page_setup.orientation === 'string'
  ) {
    inst.format = page_setup.format;
    inst.orientation = page_setup.orientation;
  }

  $.each(inst.fabricObjects, function (index, fabricObj) {
    console.log('aadd')
    if (pages.length > index) {
      fabricObj.loadFromJSON(pages[index], function () {
        inst.fabricObjectsData[index] = fabricObj.toJSON();
      });
    }
  });
  inst.updateAnnotationScale(page_setup.scale);

  var fabricObj = inst.fabricObjects[inst.active_canvas];
  fabricObj.setBackgroundImage(inst.background, fabricObj.renderAll.bind(fabricObj));
};

PDFAnnotate.prototype.removeLineConnector = function () {
  $('#line-connector-root').hide().removeClass('active').empty();
};

if (typeof window !== 'undefined') {
  window.PDFAnnotate = PDFAnnotate;
}

export default PDFAnnotate;
