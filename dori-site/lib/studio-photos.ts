export type StudioPhoto = { src: string; originalSrc?: string; alt: string; caption: string; description?: string };

export const studioPhotos: Record<string, StudioPhoto[]> = {
  "a4-drawings": [
    { src: "/images/studio/a4-original.png", originalSrc: "/images/erica-hermani/a4-original.jpg", alt: "Studio presentation of the A4 greyscale Erica hermani drawing", caption: "Erica hermani · original A4 greyscale drawing", description: "Original A4 greyscale botanical drawing of Erica hermani, an endangered species found in the Hermanus area." },
    { src: "/images/studio/leucospernum-grandiflora-a4.png", originalSrc: "/images/leucospernum-grandiflora/a4-original.jpg", alt: "Studio presentation of the A4 botanical drawing", caption: "A4 Leucospernum grandiflora" },
    { src: "/images/studio/protea-odorata-a4.png", alt: "Studio presentation of the Protea odorata A4 greyscale drawing", caption: "A4 greyscale drawings" },
    { src: "/images/studio/erica-recurvata-a4.png", alt: "Studio presentation of the Erica recurvata A4 greyscale drawing", caption: "Erica recurvata A4 greyscale drawing" },
    { src: "/images/studio/freylinia-viseri-a4.png", alt: "Studio presentation of the Freylinia viseri A4 original drawing", caption: "Freylinia viseri A4original drawing" },
    { src: "/images/studio/apalanthus-linearis-a4.png", alt: "Studio presentation of the Apalanthus linearis A4 original drawing", caption: "Apalanthus linearis A4original drawing" },
  ],
  "mini-canvases": [
    { src: "/images/studio/mini-canvas.png", originalSrc: "/images/erica-hermani/canvas.jpg", alt: "Studio presentation of the greyscale Erica hermani miniature canvas", caption: "Erica hermani · 7 × 7 cm miniature canvas", description: "Original greyscale botanical sketch, drawn by hand on a miniature 7 × 7 cm canvas." },
    { src: "/images/studio/leucospernum-grandiflora-canvas.png", originalSrc: "/images/leucospernum-grandiflora/canvas-original.jpg", alt: "Studio presentation of the botanical canvas", caption: "Canvas Leucospernum grandiflora" },
    { src: "/images/studio/protea-odorata-canvas.png", alt: "Studio presentation of the Protea odorata small canvas", caption: "Protea odorata small canvas" },
    { src: "/images/studio/erica-recurvata-canvas.png", alt: "Studio presentation of the Erica recurvata small canvas", caption: "Erica recurvata small canvas" },
    { src: "/images/studio/freylinia-viseri-canvas.png", alt: "Studio presentation of the Freylinia viseri small canvas", caption: "Freylinia viseri small canvas" },
    { src: "/images/studio/apalanthus-linearis-canvas.png", alt: "Studio presentation of the Apalanthus linearis small canvas", caption: "Apalanthus linearis small canvas" },
  ],
  "samplers": [
    { src: "/images/studio/binding-sampler.png", originalSrc: "/images/samplers/japanese-binding.jpg", alt: "Studio presentation of a colourful Japanese binding sampler", caption: "Japanese binding sampler · detail", description: "Framed sampler of Japanese paper and card, showing a complex Japanese binding that could be used for a larger book." },
    { src: "/images/studio/leucospernum-grandiflora-sampler.png", originalSrc: "/images/leucospernum-grandiflora/sampler-original.jpg", alt: "Studio presentation of the patterned botanical binding sampler", caption: "Sampler Leucospernum grandiflora" },
    { src: "/images/studio/protea-odorata-sampler.png", alt: "Studio presentation of the Protea odorata sampler", caption: "Protea odorata sampler" },
    { src: "/images/studio/erica-recurvata-sampler.png", alt: "Studio presentation of the Erica recurvata sampler", caption: "Erica recurvata sampler" },
    { src: "/images/studio/freylinia-viseri-sampler.png", alt: "Studio presentation of the Freylinia viseri sampler", caption: "Freylinia viseri sampler" },
    { src: "/images/studio/apalanthus-linearis-sampler.png", alt: "Studio presentation of the Apalanthus linearis sampler", caption: "Apalanthus linearis sampler" },
  ],
  "japanese-journals": [
    { src: "/images/studio/small-journal.png", originalSrc: "/images/erica-hermani/small-book-front.jpg", alt: "Studio presentation of the small hand bound Erica hermani botanical journal", caption: "Erica hermani · 15 × 10 cm botanical journal", description: "Tiny hand bound illustrated botanical journal (15 × 10 cm), featuring an original greyscale drawing and simple Japanese stab binding." },
    { src: "/images/studio/leucospernum-grandiflora-small-book.png", originalSrc: "/images/leucospernum-grandiflora/small-book-original.jpg", alt: "Studio presentation of the small hand bound botanical book", caption: "Small book Leucospernum grandiflora" },
    { src: "/images/studio/protea-odorata-small-book.png", alt: "Studio presentation of the Protea odorata small botanical journal", caption: "Protea odorata small botanical journal" },
    { src: "/images/studio/erica-recurvata-small-book.png", alt: "Studio presentation of the Erica recurvata small botanical journal", caption: "Erica recurvata small botanical journal" },
    { src: "/images/studio/freylinia-viseri-small-book.png", alt: "Studio presentation of the Freylinia viseri small book", caption: "Freylinia viseri small book" },
    { src: "/images/studio/apalanthus-linearis-small-book.png", alt: "Studio presentation of the Apalanthus linearis small book", caption: "Apalanthus linearis small book" },
  ],
};
