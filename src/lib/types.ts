export type Lang = "gu" | "en";
export type ProfileStatus = "pending" | "approved" | "rejected" | "suspended";

export type Profile = {
  id: string;
  role: "reporter" | "admin";
  name: string;
  mobile: string;
  email: string;
  city: string;
  status: ProfileStatus;
  rejection_reason: string | null;
  payment_screenshot_path: string | null;
  photo_path: string | null;
  payment_submitted_at: string | null;
  created_at: string;
};

export type Category = {
  id: number;
  slug: string;
  name_gu: string;
  name_en: string;
  icon: string;
  sort_order: number;
};

export type ArticleCard = {
  id: number;
  title: string;
  slug: string;
  summary: string;
  cover_image_path: string | null;
  published_at: string | null;
  author_name: string;
  is_breaking: boolean;
  category_id: number | null;
  language: Lang;
};

export type Article = ArticleCard & {
  author_photo_path: string | null;
  author_id: string;
  body: string;
  status: "draft" | "published";
  featured_requested: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
};

export type IdCardProfile = {
  id: string;
  role: "reporter" | "admin";
  status: ProfileStatus;
  name: string;
  mobile: string;
  city: string;
  photo_path: string | null;
  designation: string;
  show_in_team: boolean;
  gender: "" | "male" | "female" | "other";
  dob: string | null;
  father_name: string;
  blood_group: string;
  address: string;
  district: string;
  pincode: string;
  whatsapp: string;
  aadhaar_path: string | null;
  id_card_status: "none" | "requested" | "approved" | "rejected";
  id_card_note: string | null;
  id_card_requested_at: string | null;
  id_card_path: string | null;
  member_no: number;
  card_issued_at: string | null;
};

export type TeamMember = {
  member_no: number;
  name: string;
  designation: string;
  city: string;
  district: string;
  photo_path: string | null;
};
