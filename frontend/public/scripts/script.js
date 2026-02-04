dayjs.locale('tr');
var file = $('#hdn_file_path').val();
var a = false;

var pdf = new PDFAnnotate('pdf-container', file, {
  onPageUpdated(page, oldData, newData) {
    //console.log(page, oldData, newData);
  },
  ready() {
      if(!a){
          getAnnotations().then(data => {
              pdf.loadFromJSON(data);
              a = true;
          });
      }
  },
  pageImageCompression: 'MEDIUM', // FAST, MEDIUM, SLOW(Helps to control the new PDF file size)
});

function getAnnotations(){
    return fetch("/note/note_4-1-2-1.json", {
        method: "GET"
    }).then(data => { return data.json() })
      .catch(function(res){ console.log(res) })
}

function zoomChange(type) {
    event.preventDefault();
    type === '+' ? pdf.zoomIn() : pdf.zoomOut();
}

function setZoom(scale) {
    if(Number(scale)){
        pdf.setZoom(scale);
    } else {
        scale === 'width' ? pdf.fitToWidth() : pdf.fitToPage();
    }
}

function changeActiveTool(event) {
  var element = $(event.target).hasClass('tool-button')
    ? $(event.target)
    : $(event.target).parents('.tool-button').first();
  $('.tool-button.active').removeClass('active');
  $(element).addClass('active');
}

function enableSelector(event) {
  event.preventDefault();
  changeActiveTool(event);
  pdf.enableSelector();
}

function enablePencil(event) {
  event.preventDefault();
  changeActiveTool(event);
  pdf.enablePencil();
}

function enableAddText(event) {
  event.preventDefault();
  changeActiveTool(event);
  pdf.enableAddText();
}

function enableMeter(event) {
    event.preventDefault();
    changeActiveTool(event);
    pdf.enableMeter();
}

function enableAddArrow(event) {
  event.preventDefault();
  changeActiveTool(event);
  pdf.enableAddArrow(function () {
    $('.tool-button').first().find('i').click();
  });
}

function addImage(event) {
  event.preventDefault();
  pdf.addImageToCanvas();
}

function enableRectangle(event) {
  event.preventDefault();
  changeActiveTool(event);
  pdf.setColor('rgba(255, 0, 0, 0.3)');
  pdf.setBorderColor('red');
  pdf.enableRectangle();
}

function savePDF() {
  pdf.savePdf('output.pdf');
}

function clearPage() {
  pdf.clearActivePage();
}

function showAnnotations() {
    if($('.annotation-layer').is(':visible')){
        pdf.removeLineConnector();
    } else {
        annoTemplate();
    }

    $('.annotation-layer').toggle();
}

function colorSeperation() {
    $('.color-list').toggle();
}

function showPdfData() {
    pdf.serializePdf(function (string) {
        fetch("/api/annotations", {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            method: "POST",
            body: string
        })
            .then(function(res){
                console.log(res)
            })
            .catch(function(res){ console.log(res) })
    });
}

$(function () {
  $('.color-tool').click(function () {
    $('.color-tool.active').removeClass('active');
    $(this).addClass('active');
    color = $(this).get(0).style.backgroundColor;
    pdf.setColor(color);
  });

  $('#brush-size').change(function () {
    var width = $(this).val();
    pdf.setBrushSize(width);
  });

  $('#font-size').change(function () {
    var font_size = $(this).val();
    pdf.setFontSize(font_size);
  });
});

document.addEventListener('keydown', function(event) {
    if (event.key === 'Backspace') {
        event.preventDefault();
        pdf.deleteSelectedObject();
        annoTemplate();
    }
});

const commentTextBox = document.getElementById('commentTextBox');
if (commentTextBox) {
    commentTextBox.addEventListener('keydown', function(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            const commentText = this.value.trim();
            if (commentText) {
                const selectedAnnotation = canvas.getActiveObject();
                if (selectedAnnotation) {
                    addCommentToAnnotation(selectedAnnotation, commentText);
                    this.value = '';
                    console.log('Yorum eklendi:', commentText);
                }
            }
        }
    });
}

var isScrolling;
$('.pdf-content').on('scroll', function() {
    let isdrawConnectorActive = $('#line-connector-root').hasClass('active');
    if(isdrawConnectorActive){
        $('#line-connector-root').hide();
        clearTimeout(isScrolling);

        isScrolling = setTimeout(function() {
            pdf.drawConnector();
        }, 200);
    }
});

function asd() {
    pdf.resultAnnotationScale();
}

let PIXEL_TO_MM_RATIO = 0; // Kalibrasyon sonucu bu değer belirlenecek

function startCalibration() {
    const calibrationBox = document.getElementById('calibration-box');
    calibrationBox.style.display = 'block';

    // Çizgi çizmek için canvas kullanın
    const canvas = document.getElementById('calibration-canvas');
    const ctx = canvas.getContext('2d');

    ctx.beginPath();
    ctx.moveTo(50, 25);
    ctx.lineTo(350, 25); // 300 piksel uzunluğunda bir çizgi
    ctx.strokeStyle = 'blue';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function calibrate() {
    const measuredLength = parseFloat(document.getElementById('measured-length').value);

    if (measuredLength && measuredLength > 0) {
        // 300 piksel çizgiye karşılık gelen fiziksel uzunluğu kullanarak oranı hesapla
        PIXEL_TO_MM_RATIO = measuredLength / 300;
        alert(`Kalibrasyon tamamlandı! 1 piksel = ${PIXEL_TO_MM_RATIO.toFixed(4)} mm`);

        // Kalibrasyon kutusunu gizle
        const calibrationBox = document.getElementById('calibration-box');
        calibrationBox.style.display = 'none';
    } else {
        alert('Lütfen geçerli bir uzunluk girin.');
    }
}
