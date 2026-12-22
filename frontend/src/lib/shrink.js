// Photos straight from a phone are far larger than anyone needs. This makes one at most `MOST` pixels
// across, as a JPEG, which also drops the place and time phones hide inside. A picture the browser can't
// open goes as it is, and the server says what's wrong with it.
const MOST = 1800;

export async function shrink(file) {
  try {
    const pic = await createImageBitmap(file);
    const by = Math.min(1, MOST / Math.max(pic.width, pic.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(pic.width * by);
    canvas.height = Math.round(pic.height * by);
    const pen = canvas.getContext("2d");
    pen.fillStyle = "#fff"; // behind anything see-through
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(pic, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}
