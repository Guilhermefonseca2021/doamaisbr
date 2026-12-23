export type PublicationStatus = "DRAFT" | "PUBLISHED";

export type Campaign = {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  coverImage: string | null;
  pixKey: string | null;
  goalAmount: number;
  netRaisedAmount: number;
  status: PublicationStatus;
  featured: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Article = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  category: string;
  status: PublicationStatus;
  publishedAt: string | null;
  createdAt: string;
};

export type PaymentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "RECEIVED"
  | "OVERDUE"
  | "EXPIRED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED"
  | "CANCELLED";

export type PaymentMethod = "PIX" | "CREDIT_CARD";

export type Donation = {
  id: string;
  campaignId: string | null;
  donorName: string | null;
  donorEmail: string | null;
  amount: number;
  refundedAmount?: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  gateway: "ASAAS";
  gatewayCheckoutId: string | null;
  gatewayCheckoutUrl?: string | null;
  gatewayPaymentId: string | null;
  attemptStatus?: "CREATING" | "READY" | "REJECTED" | "UNKNOWN";
  createdAt: string;
  paidAt: string | null;
};

export type Profile = {
  id: string;
  name: string | null;
  email: string;
  role: "ADMIN" | "USER";
  createdAt: string;
};
