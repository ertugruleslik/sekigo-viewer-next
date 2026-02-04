const typeFormat = (type) => {
    let val = "";
    switch (type) {
        case 'i-text':
            val = "fa fa-font";
            break;
        case 'text':
            val = "fa fa-font";
            break;
        case 'lineArrow':
            val = "fa fa-arrow-up";
            break;
        case 'image':
            val = "fa fa-picture-o";
            break;
        case 'rect':
            val = "fa fa-square-o";
            break;
        case 'path':
            val = "fa fa-pencil-square-o";
            break;
    }

    return val;
}

const colorTypeFormat = ({ "egInk:type": type, "egInk:name": name, "egInk:dotshape": dotShape }) => {
    if (type === "pantone") {
        return `${type.toUpperCase()} ${name} ${dotShape || ''}`.trim();
    }
    return name;
}

function egInkToRGB(r, g, b) {
    const red = Math.round(r * 255);
    const green = Math.round(g * 255);
    const blue = Math.round(b * 255);
    return [ red, green, blue ];
}

function colorSeperationTemplate(inks) {
    $.each(inks, function(index, ink) {
        const check = $("<input>", {
            type: "checkbox",
            value: colorTypeFormat(ink),
            checked: true
        });

        const [ red, green, blue ] = egInkToRGB(
            parseFloat(ink["egInk:r"]),
            parseFloat(ink["egInk:g"]),
            parseFloat(ink["egInk:b"])
        );
        const rgbColor = `rgb(${red},${green},${blue})`;
        const rgbArr = [red, green, blue];
        check.attr("data-color", rgbArr);

        // Change event listener
        check.on('change', function(event) {
            const checkbox = $(this);
            const color = checkbox.attr("data-color");

            if (checkbox.is(':checked')) {
                console.log(`Checkbox checked. RGB value: ${color}`);
            } else {
                colorChange(pdf, color)
                console.log(`Checkbox unchecked. RGB value: ${color}`);
            }
        });

        const label = $("<label>", { class: "check-item" });
        const textNode = document.createTextNode(check.val());
        const checkmark = $("<span>", { class: "checkmark" });

        checkmark.css({
            "background-color": rgbColor,
            "border": `3px solid ${rgbColor}`
        });

        label.append(check).append(textNode).append(checkmark);
        $("#inkList").append(label);
    });
}


function annoTemplate() {
    pdf.serializePdf(function (string) {
        let data = JSON.parse(string);
        //console.log(data.pages[0].objects)
        let lineData = '';
        let totalAnnotation = 0;

        $.each(data.pages , function( index, value ) {
            totalAnnotation += value.objects.length;
            if(value.objects.length > 0) {
                let cell = '';
                $.each(value.objects , function( i, val ) {
                    cell += "<li class='' data-id='"+ val.id +"' onClick='pdf.selectItem("+ i +", this)'>\n" +

                        "       <i class='icon "+ typeFormat(val.type) +"'></i>\n" +
                        "       <div class='cell-box'><span class='author'>"+ val.author +"</span> <span class='date'>"+ dayjs(val.annotationDate, 'DD-MM-YYYY HH:mm Z').format('DD MMMM YYYY HH:mm') +"</span></div>\n" +

                        "       </div>\n" +
                        "</li>\n"
                });

                lineData += "<div class='annotation-page-number'>Page "+ parseInt(index+1) +"</div><ul class='annotation-list'></div>"+ cell + "</ul>"
            }
        });

        $('.annotation-layer-content').html(lineData);
        $('.annotation-length').html(`(${totalAnnotation})`);
    });
}