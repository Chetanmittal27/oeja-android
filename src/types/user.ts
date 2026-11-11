export interface OejaUser {
  id: string;
  name: string;
  phone?: string;
  language: "en" | "hi";
  isDemoUser?: boolean;
}
