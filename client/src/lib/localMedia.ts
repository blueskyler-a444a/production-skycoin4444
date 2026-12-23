/** Bundled public media. These files ship with the app and do not need object storage. */
export const LOCAL_MEDIA = {
  founderPortrait: "/media/founder-1-glasses.jpg",
  founderLifestyle: "/media/founder-2-archway.jpg",
  founderGarden: "/media/founder-3-garden.jpg",
  founderSkyline: "/media/founder-4-skyline.jpg",
  founderCar: "/media/founder-5-car.jpg",
  photoPlaceholder: "/media/photo-placeholder.svg",
  hopeAiMark: "/media/hope-ai-mark.svg",
} as const;

export const FOUNDER_GALLERY = [
  { src: LOCAL_MEDIA.founderPortrait, alt: "Skyler Blue smiling in glasses", width: 720, height: 542 },
  { src: LOCAL_MEDIA.founderLifestyle, alt: "Skyler Blue standing in an archway", width: 720, height: 1153 },
  { src: LOCAL_MEDIA.founderGarden, alt: "Skyler Blue in a botanical garden", width: 665, height: 960 },
  { src: LOCAL_MEDIA.founderSkyline, alt: "Skyler Blue by a city skyline at night", width: 650, height: 958 },
  { src: LOCAL_MEDIA.founderCar, alt: "Skyler Blue standing outdoors beside a car", width: 720, height: 960 },
] as const;
