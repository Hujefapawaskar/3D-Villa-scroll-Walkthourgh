/**
 * What the buyer reads. Floors and rooms drive the scroll story, the SVG
 * overlay, the floor explorer and the room labels on the blueprint.
 *
 * `rect` is [x1, z1, x2, z2] and `volumes` are [x1, z1, x2, z2, y1, y2], in the
 * model's own metres. `cut` is the height of the blueprint section.
 * `tour` is the panorama a room opens on (see data/tour.js), and `look` the way
 * it faces first, in radians, where that is not the panorama's own opening view.
 */

export const FLOORS = [
  {
    id: "terrace",
    index: "02",
    name: "The Sky Deck",
    level: "Second floor",
    height: 6.36,
    area: "108 m²",
    cut: 7.5,
    line: "A living room with the roof slid back.",
    summary: "A glazed lounge under the cedar canopy, open to planted terraces on three sides. This is where evenings end.",
    volumes: [
      [-6.62, -5.6, 6.6, 3.9, 6.08, 7.42],
      [-2.4, -5.35, 5.1, 2.95, 6.3, 8.9],
    ],
    rooms: [
      { id: "sky-lounge", name: "Sky Lounge", rect: [-2.3, -4.6, 5, 2.7], area: "53 m²", finish: "Limestone, smoked oak", aspect: "All sides", note: "A bar, a long sofa and glass on every side that has a view.", tour: "four-bedroom/family-lounge" },
      { id: "solarium", name: "Solarium", rect: [-6.3, -5, -2.6, 2.8], area: "29 m²", finish: "Limestone, planting", aspect: "South-west", note: "Two chairs, an olive tree and the last of the sun.", tour: "three-bedroom/balcony" },
    ],
  },
  {
    id: "upper",
    index: "01",
    name: "The Suites",
    level: "First floor",
    height: 3.18,
    area: "108 m²",
    cut: 4.35,
    line: "Mornings begin over the water.",
    summary: "Two suites, a study and a stone bath, arranged around an open stair. A glass balcony runs the full width of the sea side.",
    volumes: [
      [-6.6, -5.55, 6.6, 3.6, 3.02, 6.2],
      [-6.62, -6.8, 6.72, -5.4, 2.9, 4.22],
      [-1.79, 2.6, 5.79, 4.7, 5.97, 6.56],
    ],
    rooms: [
      { id: "primary-suite", name: "Primary Suite", rect: [1.8, -1.45, 6.2, 3.1], area: "20 m²", finish: "Thermowood, linen", aspect: "East and street", note: "A double-height window at the foot of the bed.", tour: "four-bedroom/primary-suite" },
      { id: "study", name: "Study", rect: [1.8, -5.1, 6.2, -1.65], area: "15 m²", finish: "Thermowood, oak", aspect: "South-west, sea", note: "A desk that faces the horizon, with the balcony one step away.", tour: "four-bedroom/childrens-room", look: -0.72 },
      { id: "guest-suite", name: "Guest Suite", rect: [-6.2, -1.05, -1.75, 2.8], area: "17 m²", finish: "Thermowood, linen", aspect: "West", note: "Corner glazing on the garden side and its own dressing wall.", tour: "four-bedroom/second-suite" },
      { id: "bath", name: "Stone Bath", rect: [-6.2, -5.1, -1.75, -1.25], area: "17 m²", finish: "Travertine, bronze", aspect: "South-west, sea", note: "A freestanding tub behind timber fins, so the view is yours alone.", tour: "four-bedroom/suite-bath" },
      { id: "gallery", name: "Gallery", rect: [-0.05, -5.1, 1.62, 3.2], area: "14 m²", finish: "Limestone, glass", aspect: "Dual aspect", note: "The landing doubles as a bridge between the street and the sea.", tour: "three-bedroom/foyer", look: 2.95 },
    ],
  },
  {
    id: "ground",
    index: "00",
    name: "The Living Floor",
    level: "Ground floor",
    height: 0,
    area: "112 m²",
    cut: 1.25,
    line: "One room, from door to water.",
    summary: "Arrival, lounge, table and pool sit on a single axis. Open the front door and the sea is already in view.",
    volumes: [
      [-6.6, -5.5, 6.55, 3.6, -0.6, 3],
      [-6.6, 3, -1.6, 4.45, -0.6, 3],
      [-7.04, 2.94, 2.18, 5.39, 2.9, 3.48],
    ],
    rooms: [
      { id: "lounge", name: "Lounge", rect: [1.7, -1.4, 6.2, 3.2], area: "21 m²", finish: "Limestone, bouclé", aspect: "East and street", note: "Set around a low stone table, under four opal globes.", tour: "four-bedroom/living-room" },
      { id: "dining", name: "Dining Room", rect: [1.7, -5.1, 6.2, -1.6], area: "16 m²", finish: "Limestone, thermowood", aspect: "South-west, sea", note: "Six seats beside five metres of glass. The pool begins outside.", tour: "four-bedroom/dining-room" },
      { id: "kitchen", name: "Kitchen", rect: [-6.3, -5.15, -1.75, -1.75], area: "15 m²", finish: "Oak, Pietra grey", aspect: "South-west, sea", note: "The counter window opens to serve the terrace directly.", tour: "four-bedroom/kitchen" },
      { id: "hall", name: "Entrance Hall", rect: [-0.05, -5.1, 1.55, 3.1], area: "13 m²", finish: "Limestone, thermowood", aspect: "Dual aspect", note: "A pivoting timber door, a floating stair and a straight view out.", tour: "three-bedroom/foyer" },
      { id: "garage", name: "Garage", rect: [-6.3, -1.55, -1.75, 4], area: "25 m²", finish: "Basalt", aspect: "Street", note: "Room for two, with vehicle charging and direct access to the kitchen.", tour: null },
      { id: "pool-court", name: "Pool Court", rect: [-6.5, -10.95, 5.68, -5.65], area: "65 m²", finish: "Limestone, thermowood", aspect: "South-west, sea", note: "Nine metres of water, level with the terrace on three sides.", tour: "four-bedroom/balcony" },
    ],
  },
];

export const getFloor = (id) => FLOORS.find((floor) => floor.id === id);

export const RESIDENCE = {
  name: "Villa 07",
  facts: [
    ["Residence", "Villa 07"],
    ["Interior", "328 m²"],
    ["Plot", "437 m²"],
    ["Orientation", "South-west, sea"],
    ["Completion", "Q4 2027"],
    ["Tenure", "Freehold"],
  ],
};
