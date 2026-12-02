export type Campaign = {
  id: string;
  title: string;
  slug: string;
  description: string;
  goalAmount: number;
  raisedAmount: number;
};

export const featuredCampaigns: Campaign[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    slug: "refugio-com-muito-amor",
    title: "Refúgio com muito amor",
    description: "Ajude a garantir alimentação, cuidados veterinários e acolhimento seguro.",
    goalAmount: 30000,
    raisedAmount: 18750,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    slug: "escola-da-comunidade",
    title: "Escola da comunidade",
    description: "Materiais escolares e atividades educativas para crianças da região.",
    goalAmount: 20000,
    raisedAmount: 8400,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    slug: "alimento-na-mesa",
    title: "Alimento na mesa",
    description: "Cestas básicas para famílias em situação temporária de vulnerabilidade.",
    goalAmount: 25000,
    raisedAmount: 16300,
  },
];
