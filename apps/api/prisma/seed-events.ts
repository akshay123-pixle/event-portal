export interface EventSeed {
  title: string;
  description: string;
  category: string;
  createdBy: 'priya' | 'james' | 'admin';
  /** Publish time relative to when the seed runs. Positive events are still waiting. */
  minutesFromNow: number;
  photos: string[];
  deleted?: boolean;
}

const HOUR = 60;
const DAY = 24 * HOUR;

export const eventSeeds: EventSeed[] = [
  {
    title: 'Open day at the container port',
    description:
      'Walk the yard with the people who run it. See how a ship is unloaded, follow one container from the quay to the gate, and ride up to a crane cab for the view.\n\nWear closed shoes. Helmets and vests are provided.',
    category: 'Logistics',
    createdBy: 'priya',
    minutesFromNow: -2 * HOUR - 10,
    photos: ['container-port', 'container-terminal', 'container-rows'],
  },
  {
    title: 'Wood-fired supper club',
    description:
      'One oven, one long table and a menu that depends on the morning market. The kitchen is open, so bring questions.',
    category: 'Food',
    createdBy: 'james',
    minutesFromNow: -9 * HOUR - 25,
    photos: ['wood-oven'],
  },
  {
    title: 'A ship out of water',
    description:
      'Dry docks are drained only a few times a year. Join a guided walk along the dock floor and stand under a hull that normally sits nine metres below the surface.',
    category: 'Logistics',
    createdBy: 'priya',
    minutesFromNow: -DAY - 4 * HOUR,
    photos: ['dry-dock'],
  },
  {
    title: 'Timber framing for beginners',
    description:
      'Two days, hand tools only. You will mark, cut and fit a joint that holds without a single nail.',
    category: 'Crafts',
    createdBy: 'james',
    minutesFromNow: -2 * DAY - 3 * HOUR - 15,
    photos: ['timber-workshop', 'marking-timber'],
  },
  {
    title: 'Winter flower market',
    description:
      'Growers sell direct from seven in the morning. Chrysanthemums and dahlias are at their best this week.',
    category: 'Markets',
    createdBy: 'priya',
    minutesFromNow: -3 * DAY - 6 * HOUR,
    photos: ['flower-market'],
  },
  {
    title: 'Sourdough Saturday',
    description:
      'Six bakers, one square and more bread than anyone can carry home. Taste first, then choose.',
    category: 'Markets',
    createdBy: 'james',
    minutesFromNow: -4 * DAY - 2 * HOUR - 40,
    photos: ['bread-market'],
  },
  {
    title: 'Harbour photography from above',
    description:
      'Learn to plan a safe drone flight near water, then compare results over coffee. Bring your own drone and licence.',
    category: 'Photography',
    createdBy: 'priya',
    minutesFromNow: -6 * DAY - 5 * HOUR,
    photos: ['harbour-quay'],
  },
  {
    title: 'Night shift at the terminal',
    description:
      'The port never closes. Spend an evening in the control room as three ships arrive within an hour of each other.',
    category: 'Logistics',
    createdBy: 'priya',
    minutesFromNow: 3 * HOUR + 20,
    photos: ['container-terminal'],
  },
  {
    title: 'Export paperwork clinic',
    description:
      'Bring a real shipment and leave with the right documents. Customs specialists answer questions one to one.',
    category: 'Trade',
    createdBy: 'admin',
    minutesFromNow: 9 * DAY + 2 * HOUR,
    photos: ['meeting-room'],
  },
  {
    title: 'First day at the forge',
    description: 'Heat, hammer and make your first hook. Small group, so everyone gets an anvil.',
    category: 'Crafts',
    createdBy: 'james',
    minutesFromNow: 30 * DAY + 5 * HOUR,
    photos: ['anvil'],
  },
  {
    title: 'Container yard walk',
    description: 'A guided walk between the stacks, from the main gate to the cranes on the quay.',
    category: 'Logistics',
    createdBy: 'priya',
    minutesFromNow: -8 * DAY,
    photos: ['container-rows'],
    deleted: true,
  },
];
