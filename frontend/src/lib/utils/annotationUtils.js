import dayjs from 'dayjs';
import 'dayjs/locale/tr';

dayjs.locale('tr');

export const typeFormat = (type) => {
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
    default:
      val = "fa fa-circle-o";
  }
  return val;
};

export const colorTypeFormat = ({ "egInk:type": type, "egInk:name": name, "egInk:dotshape": dotShape }) => {
  if (type === "pantone") {
    return `${type.toUpperCase()} ${name} ${dotShape || ''}`.trim();
  }
  return name;
};

export const egInkToRGB = (r, g, b) => {
  const red = Math.round(r * 255);
  const green = Math.round(g * 255);
  const blue = Math.round(b * 255);
  return [red, green, blue];
};

export const formatAnnotationDate = (dateString) => {
  return dayjs(dateString, 'MM-DD-YYYY HH:mm Z').format('DD MMMM YYYY HH:mm');
};

export const generateAnnotationId = () => {
  return Math.floor(100000 + Math.random() * 900000);
};

export const getCurrentAnnotationDate = () => {
  return dayjs().format('MM-DD-YYYY HH:mm Z');
};

export const getPixelsPerMM = (scale) => {
  const mmPx = 2.835;
  return mmPx * scale;
};

export const calculateDistanceInMM = (p1, p2, pixelsPerMM) => {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const distanceInPixels = Math.sqrt(dx * dx + dy * dy);
  return distanceInPixels / pixelsPerMM;
};
