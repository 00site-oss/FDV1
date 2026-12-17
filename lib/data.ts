export type Offer = {
  id: string;
  title: string;
  desc: string;
  points: number;
  category: "Banking" | "Shopping" | "Apps";
  icon: "bank" | "piggy" | "phone" | "refer";
};

export const OFFERS: Offer[] = [
  {
    id: "o1",
    title: "Open Checking Account",
    desc: "Earn on first deposit",
    points: 250,
    category: "Banking",
    icon: "bank",
  },
  {
    id: "o2",
    title: "Save with Partner Bank",
    desc: "Open high-yield savings",
    points: 150,
    category: "Banking",
    icon: "piggy",
  },
  {
    id: "o3",
    title: "Install Budget App",
    desc: "Download & link account",
    points: 75,
    category: "Apps",
    icon: "phone",
  },
  {
    id: "o4",
    title: "Refer a Friend",
    desc: "Get points when friends join",
    points: 100,
    category: "Shopping",
    icon: "refer",
  },
];

export type Survey = {
  id: string;
  title: string;
  minutes: number;
  points: number;
};

export const SURVEYS: Survey[] = [
  { id: "s1", title: "Consumer Banking Habits", minutes: 5, points: 50 },
  { id: "s2", title: "Digital Wallet Preferences", minutes: 3, points: 35 },
  { id: "s3", title: "Shopping & Cashback Poll", minutes: 4, points: 40 },
  { id: "s4", title: "Monthly Budget Survey", minutes: 6, points: 60 },
];

export type Reward = {
  id: string;
  title: string;
  priceLabel: string;
  cost: number;
  category: "Gift Cards" | "Cashback" | "Debit Card";
  icon: "debit" | "coffee" | "cashback" | "store";
};

export const REWARDS: Reward[] = [
  {
    id: "r1",
    title: "Virtual Debit Card",
    priceLabel: "$10",
    cost: 1000,
    category: "Debit Card",
    icon: "debit",
  },
  {
    id: "r2",
    title: "Coffee Gift Card",
    priceLabel: "$5",
    cost: 500,
    category: "Gift Cards",
    icon: "coffee",
  },
  {
    id: "r3",
    title: "Direct Cashback",
    priceLabel: "$1",
    cost: 100,
    category: "Cashback",
    icon: "cashback",
  },
  {
    id: "r4",
    title: "Online Store Voucher",
    priceLabel: "$25",
    cost: 2500,
    category: "Gift Cards",
    icon: "store",
  },
];
