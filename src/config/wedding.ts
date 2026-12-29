// Everything you will want to edit lives here.

export type IntroPhoto = {
  src: string;
  /**
   * The part of the photo that may be shown, as fractions of its size:
   * [left, top, right, bottom]. It is trimmed further to match the screen's shape.
   */
  crop: [number, number, number, number];
  /** The point to keep in view when trimming: [x, y] as fractions of the full photo. */
  focus?: [number, number];
  /** Never trim to less than this share of the crop (1 = never trim). Default 0.72. */
  minKeep?: number;
  /**
   * Instead of one photo, build the scene from cut-outs of real photos.
   * Each part: the area to cut (fractions of that photo), where its centre goes
   * (`at`, fractions of the scene), how tall it is (fraction of the scene height),
   * and how far to turn it in degrees (minus = anticlockwise).
   */
  compose?: {
    aspect: number;
    parts: {
      src: string;
      crop: [number, number, number, number];
      at: [number, number];
      height: number;
      rotate: number;
    }[];
  };
  /** Brightness boost: 1 = unchanged, 1.4 = brighter. */
  gain?: number;
  /** True for a drawing on a black background: black areas get no dots at all. */
  drawing?: boolean;
  /**
   * Lighten skin tones inside oval spots. x, y = centre and rx, ry = size, all as
   * fractions of the full photo (0,0 = top-left). amount: 0 = off, 0.12 = a little, 0.3 = a lot.
   */
  lightenSkin?: { x: number; y: number; rx: number; ry: number; amount: number }[];
};

export type WeddingEvent = {
  key: "mehndi" | "barat" | "walima";
  title: string;
  urdu: string;
  /** YYYY-MM-DD */
  date: string;
  time: string;
  venue: string;
  note: string;
};

export const wedding = {
  groom: "Ahmad",
  bride: "Fouzia",
  tagline: "Together with their families",

  // The cards you scroll through after opening, in order.
  // TODO: only the Mehndi date is confirmed. Barat/Walima dates, all times and venues are placeholders.
  events: [
    {
      key: "mehndi",
      title: "Mehndi",
      urdu: "مہندی",
      date: "2027-03-10",
      time: "Time to be announced",
      venue: "Venue to be announced",
      note: "An evening of colour, music and henna",
    },
    {
      key: "barat",
      title: "Barat",
      urdu: "بارات",
      date: "2027-03-11",
      time: "Time to be announced",
      venue: "Venue to be announced",
      note: "The groom arrives and two families become one",
    },
    {
      key: "walima",
      title: "Walima",
      urdu: "ولیمہ",
      date: "2027-03-12",
      time: "Time to be announced",
      venue: "Venue to be announced",
      note: "A dinner to celebrate the newlyweds",
    },
  ] as WeddingEvent[],

  closing: {
    message: "Your presence and prayers are the greatest gift we could ask for.",
    // Fill these in to show the buttons on the last card. Leave "" to hide them.
    rsvpWhatsApp: "", // number with country code, digits only, e.g. "923001234567"
    mapUrl: "", // Google Maps link to the venue
  },

  // Photos the particles form, in order. They loop.
  introPhotos: [
    // Both of you cut from the ring photo and turned to face each other.
    {
      src: "",
      crop: [0, 0, 1, 1],
      drawing: true,
      minKeep: 1,
      gain: 1.45,
      compose: {
        aspect: 0.9,
        parts: [
          // Groom on the left turned up to look right, bride on the right turned to look left.
          { src: "/photos/couple-2.jpg", crop: [0.2, 0.1, 0.53, 0.64], at: [0.29, 0.48], height: 0.74, rotate: -28 },
          { src: "/photos/couple-2.jpg", crop: [0.54, 0.1, 0.89, 0.64], at: [0.71, 0.5], height: 0.74, rotate: 24 },
        ],
      },
    },
    {
      src: "/photos/couple-1.jpg",
      crop: [0.04, 0.06, 0.96, 0.84],
      focus: [0.5, 0.4],
      lightenSkin: [
        { x: 0.316, y: 0.234, rx: 0.13, ry: 0.1, amount: 0.12 }, // groom's face
        { x: 0.21, y: 0.617, rx: 0.07, ry: 0.05, amount: 0.12 }, // his hands
        { x: 0.45, y: 0.617, rx: 0.07, ry: 0.05, amount: 0.12 },
      ],
    },
    // Drawn silhouette of a couple facing each other (not a real photo).
    { src: "/photos/silhouette.svg", crop: [0, 0, 1, 1], drawing: true, minKeep: 1 },
    {
      src: "/photos/couple-2.jpg",
      crop: [0.02, 0.0, 0.98, 0.92],
      focus: [0.55, 0.45],
      minKeep: 0.76, // wide enough that both faces always stay in view on a phone
      lightenSkin: [
        { x: 0.35, y: 0.4, rx: 0.17, ry: 0.3, amount: 0.12 }, // groom's face
        { x: 0.44, y: 0.87, rx: 0.1, ry: 0.12, amount: 0.12 }, // his hands
      ],
    },
  ] as IntroPhoto[],
};
