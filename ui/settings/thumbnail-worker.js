// Makes the small wallpaper copies for Astrelle Settings' tiles (settings.mjs), away from the page
// so it stays smooth while they're made: reads a picture, scales it to 320px wide, saves a JPEG.
// Also, full size, Silk in a colour theme's colour (scripts/wallpaper.mjs).

const TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", gif: "image/gif" };

// The picture, decoded off the main thread: ImageDecoder decodes on Firefox's image threads, while
// createImageBitmap, in a worker, hands the decoding back to the main thread and stalls the browser
// (a third of a second for a large photo). createImageBitmap stays for what ImageDecoder can't read.
async function decode(path) {
  const bytes = await IOUtils.read(path);
  const type = TYPES[path.split(".").pop().toLowerCase()];
  if (typeof ImageDecoder === "function" && type && await ImageDecoder.isTypeSupported(type)) {
    const decoder = new ImageDecoder({ data: bytes, type });
    try {
      const { image } = await decoder.decode();
      return Object.assign(image, { width: image.displayWidth, height: image.displayHeight });
    } finally {
      decoder.close();
    }
  }
  return createImageBitmap(new Blob([bytes]));
}

// The light on the silk takes the colour, strongest in the soft glow either side of a fold and
// paling to white at the very brightest, as light on dyed satin does; the shadows stay black. For
// each channel, what each brightness becomes.
function tints(hex) {
  return [1, 3, 5].map(i => {
    const colour = parseInt(hex.slice(i, i + 2), 16) / 255;
    return Uint8ClampedArray.from({ length: 256 }, (_, v) => {
      const light = v / 255;
      const dyed = 0.85 * (1 - light ** 3);
      return 255 * light * (1 - dyed * (1 - colour)) * 1.12;
    });
  });
}

onmessage = async ({ data: { id, path, copy, frosted, tint } }) => {
  try {
    const picture = await decode(path);
    const width = tint ? picture.width : frosted === "glass" ? 480 : 320;
    const canvas = new OffscreenCanvas(width, Math.round(width * picture.height / picture.width));
    const context = canvas.getContext("2d");
    if (frosted === "glass") {
      // The sidebar's frosted glass, made once: blurred and brightened as the glass blurs what's
      // behind it (30 px on a 1920-pixel-wide window, saturated 170%), so the sidebar can show it
      // instead of blurring the wallpaper again whenever anything in it moves. Over the plain
      // picture, which shows where the blur fades at the edges.
      context.imageSmoothingQuality = "high";
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
      context.filter = `blur(${(30 * width) / 1920}px) saturate(170%)`;
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    } else if (frosted) {
      // Shrunk to a few dozen pixels and smoothly stretched back: the picture as if through
      // frosted glass, without the cost of blurring it on every frame.
      let tiny = picture;
      while (tiny.width > 24) { // halving each time, so every pixel of the picture counts
        const half = new OffscreenCanvas(Math.max(24, Math.round(tiny.width / 2)), Math.max(1, Math.round(tiny.height / 2)));
        half.getContext("2d").drawImage(tiny, 0, 0, half.width, half.height);
        tiny = half;
      }
      context.imageSmoothingQuality = "high";
      context.filter = "blur(6px)";
      context.drawImage(tiny, -24, -24, canvas.width + 48, canvas.height + 48); // past the edges, which a blur fades
    } else {
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    }
    if (tint) {
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const [red, green, blue] = tints(tint);
      const p = pixels.data;
      for (let i = 0; i < p.length; i += 4) {
        const v = Math.round(0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]);
        p[i] = red[v];
        p[i + 1] = green[v];
        p[i + 2] = blue[v];
      }
      context.putImageData(pixels, 0, 0);
    }
    picture.close();
    const jpeg = await canvas.convertToBlob({ type: "image/jpeg", quality: tint ? 0.9 : 0.82 });
    await IOUtils.makeDirectory(PathUtils.parent(copy));
    await IOUtils.write(copy, new Uint8Array(await jpeg.arrayBuffer()));
    postMessage({ id, ok: true });
  } catch (e) {
    postMessage({ id, ok: false, error: String(e) });
  }
};
