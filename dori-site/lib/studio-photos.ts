export type StudioPhoto = { src: string; originalSrc?: string; alt: string; caption: string; description?: string };

export const studioPhotos: Record<string, StudioPhoto[]> = {
  "a4-drawings": [
    { src: "/images/studio/a4-original.png", originalSrc: "/images/erica-hermani/a4-original.jpg", alt: "Studio presentation of the A4 greyscale Erica hermani drawing", caption: "Erica hermani · original A4 greyscale drawing", description: "Original A4 greyscale botanical drawing of Erica hermani, an endangered species found in the Hermanus area." },
  ],
  "mini-canvases": [
    { src: "/images/studio/mini-canvas.png", originalSrc: "/images/erica-hermani/canvas.jpg", alt: "Studio presentation of the greyscale Erica hermani miniature canvas", caption: "Erica hermani · 7 × 7 cm miniature canvas", description: "Original greyscale botanical sketch, drawn by hand on a miniature 7 × 7 cm canvas." },
  ],
  "samplers": [
    { src: "/images/studio/binding-sampler.png", originalSrc: "/images/samplers/japanese-binding.jpg", alt: "Studio presentation of a colourful Japanese binding sampler", caption: "Japanese binding sampler · detail", description: "Framed sampler of Japanese paper and card, showing a complex Japanese binding that could be used for a larger book." },
  ],
  "japanese-journals": [
    { src: "/images/studio/small-journal.png", originalSrc: "/images/erica-hermani/small-book-front.jpg", alt: "Studio presentation of the small hand bound Erica hermani botanical journal", caption: "Erica hermani · 15 × 10 cm botanical journal", description: "Tiny hand bound illustrated botanical journal (15 × 10 cm), featuring an original greyscale drawing and simple Japanese stab binding." },
  ],
};
