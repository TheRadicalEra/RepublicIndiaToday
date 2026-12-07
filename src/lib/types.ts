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
