export type ItemKind = "lost" | "found";
export type ItemStatus = "open" | "returned" | "closed";
export type ClaimStatus = "pending" | "approved" | "declined" | "returned" | "withdrawn";

export type Item = {
  id: string;
  kind: ItemKind;
  user_id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  location_detail: string;
  happened_on: string;
  photo_path: string | null;
  handoff: "with_finder" | "desk" | null;
  desk: string | null;
  status: ItemStatus;
  created_at: string;
};

export type Question = { id: string; item_id: string; position: number; question: string };

export type ClaimAnswer = { question: string; answer: string };

export type Claim = {
  id: string;
  item_id: string;
  claimant_id: string;
  answers: ClaimAnswer[];
  lost_where: string;
  lost_when: string;
  extra: string;
  status: ClaimStatus;
  decision_note: string;
  pickup_instructions: string;
  created_at: string;
  decided_at: string | null;
  returned_at: string | null;
};

export type Notification = {
  id: string;
  kind: string;
  title: string;
  body: string;
  href: string;
  read_at: string | null;
  created_at: string;
};

export type Activity = {
  id: string;
  item_id: string;
  actor_id: string | null;
  kind: "lost" | "found" | "returned";
  title: string;
  body: string;
  created_at: string;
};

export type Profile = { id: string; full_name: string; role: "student" | "staff" };
