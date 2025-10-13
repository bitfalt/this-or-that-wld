export type Question = {
  _id: string;
  id: string;
  optionA: string;
  optionB: string;
  text?: string;
  type: "free" | "premium";
  isActive: boolean;
  createdAt: number;
};

export type Choice = "A" | "B";

export type Aggregate = {
  countA: number;
  countB: number;
};

export type User = {
  walletAddress: string;
  username?: string;
  profilePictureUrl?: string;
  createdAt: number;
  lastActive: number;
};

export type DailySet = {
  _id: string;
  dayId: string;
  date: number;
  freeQuestions: Question[];
  premiumQuestions: Question[];
  createdAt: number;
};

export type Progress = {
  answeredIds: string[];
  totalAnswered: number;
};

export type Entitlement = {
  premiumEntitled: boolean;
  grantedAt?: number;
  transactionHash?: string;
};