/**
 * Wallpapers for the backdrop.
 *
 * Apart from the original Bhakti Center artwork, every image is a public-domain
 * painting or print (most by Raja Ravi Varma, 1848–1906, or his press),
 * sourced from Wikimedia Commons. They were cropped to remove paper margins and
 * catalogue labels, and resized for the web.
 *
 * To add one: drop `<id>.webp` and `<id>-thumb.webp` (about 240×320) into
 * src/assets/wallpapers/, then add an entry below. Only use images you own or
 * that are public domain or openly licensed.
 */

// Vite turns every file in the folder into a URL: { "./assets/wallpapers/x.webp": "/assets/x-hash.webp" }
const files = import.meta.glob("./assets/wallpapers/*.webp", { eager: true, import: "default" });
const asset = (name) => files[`./assets/wallpapers/${name}.webp`];

const COMMONS = "https://commons.wikimedia.org/wiki/File:";

const CATALOGUE = [
  {
    id: "bhakti-center",
    name: "Bhakti Center",
    deity: "Shiva",
    original: true, // the starry artwork the app launched with
  },
  {
    id: "shankar",
    name: "Shiva, Parvati & Ganesh",
    deity: "Shiva",
    credit: "Ravi Varma Press, c. 1910s",
    source: `${COMMONS}A_version_from_the_Ravi_Varma_press-_%22Shankar,%22_c.1910%27s.jpg`,
  },
  {
    id: "shiva-nandi",
    name: "Shiva & Parvati with Nandi",
    deity: "Shiva",
    credit: "Raja Ravi Varma",
    source: `${COMMONS}An_Oleograph_of_Shiva,_Parvati_and_Nandi_by_Raja_Ravi_Varma.jpg`,
  },
  {
    id: "radha-krishna",
    name: "Radha & Krishna",
    deity: "Krishna",
    credit: "Calcutta lithograph, c. 1895 (British Museum)",
    source: `${COMMONS}Popular_print,_album_(BM_2003,1022,0.63).jpg`,
  },
  {
    id: "yashoda-krishna",
    name: "Yashoda & Bal Krishna",
    deity: "Krishna",
    credit: "Raja Ravi Varma",
    source: `${COMMONS}Yashoda_with_Krishna,_Raja_Ravi_Varma.jpg`,
  },
  {
    id: "ram-darbar",
    name: "Ram Darbar",
    deity: "Ram",
    credit: "Raja Ravi Varma, lithograph",
    source: `${COMMONS}Ramapanchayan,_Raja_Ravi_Varma_(Lithograph).jpg`,
  },
  {
    id: "hanuman",
    name: "Hanuman lifts the mountain",
    deity: "Hanuman",
    credit: "Ravi Varma Press, 1910s",
    source: `${COMMONS}Hanuman_fetches_the_herb-bearing_mountain,_in_a_print_from_the_Ravi_Varma_Press,_1910%27s.jpg`,
  },
  {
    id: "ganesh",
    name: "Ganesh with Riddhi & Siddhi",
    deity: "Ganesh",
    credit: "Ravi Varma Press, c. 1910",
    source: `${COMMONS}Ganesh_himself_has_two_wives,_Riddhi_and_Siddhi,_as_in_this_domestic_pose_from_the_Ravi_Varma_Press,_c.1910.jpg`,
  },
  {
    id: "lakshmi",
    name: "Lakshmi",
    deity: "Lakshmi",
    credit: "Raja Ravi Varma",
    source: `${COMMONS}Lakshmi_by_Raja_Ravi_Varma.jpg`,
  },
  {
    id: "saraswati",
    name: "Saraswati",
    deity: "Saraswati",
    credit: "Raja Ravi Varma, 1894",
    source: `${COMMONS}Saraswati_by_Raja_Ravi_Varma.jpg`,
  },
  {
    id: "durga",
    name: "Durga, Mahishasura Mardini",
    deity: "Durga",
    credit: "Ravi Varma Press, c. 1910",
    source: `${COMMONS}Mahishasura-mardini.jpg`,
  },
  {
    id: "murugan",
    name: "Murugan",
    deity: "Murugan",
    credit: "Raja Ravi Varma",
    source: `${COMMONS}Murugan_by_Raja_Ravi_Varma.jpg`,
  },
];

export const WALLPAPERS = CATALOGUE.map((wallpaper) => ({
  ...wallpaper,
  // The original artwork is drawn by CSS (with responsive WebP sizes), so it has no `src`.
  src: wallpaper.original ? null : asset(wallpaper.id),
  thumb: asset(`${wallpaper.id}-thumb`),
}));

export const DEFAULT_WALLPAPER_ID = "bhakti-center";

export function findWallpaper(id) {
  return WALLPAPERS.find((wallpaper) => wallpaper.id === id) ?? WALLPAPERS[0];
}
