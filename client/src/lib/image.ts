export function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not encode the photo as JPEG.'))
          return
        }
        resolve(blob)
      },
      'image/jpeg',
      quality,
    )
  })
}

export function loadImageElement(
  src: string,
  options: { crossOrigin?: boolean; failureMessage: string },
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    if (options.crossOrigin) image.crossOrigin = 'anonymous'
    image.decoding = 'async'
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new Error(options.failureMessage))
        return
      }
      resolve(image)
    }
    image.onerror = () => reject(new Error(options.failureMessage))
    image.src = src
  })
}
