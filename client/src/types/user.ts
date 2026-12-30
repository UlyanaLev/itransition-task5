export interface User {
  id: string;
  name: string;
  email: string;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Banner {
  kind: "info" | "success" | "danger";
  text: string;
}
