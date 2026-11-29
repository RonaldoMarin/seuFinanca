export const defaultCategories = [
  { id: "moradia", name: "Moradia", icon: "House", color: "#0A84FF", essential: true, sortOrder: 1 },
  { id: "mercado", name: "Mercado", icon: "ShoppingCart", color: "#34C759", essential: true, sortOrder: 2 },
  { id: "alimentacao-fora", name: "Alimentação fora", icon: "UtensilsCrossed", color: "#FF9F0A", essential: false, sortOrder: 3 },
  { id: "transporte", name: "Transporte", icon: "Car", color: "#5E5CE6", essential: true, sortOrder: 4 },
  { id: "saude", name: "Saúde", icon: "HeartPulse", color: "#FF453A", essential: true, sortOrder: 5 },
  { id: "educacao", name: "Educação", icon: "GraduationCap", color: "#64D2FF", essential: true, sortOrder: 6 },
  { id: "lazer", name: "Lazer", icon: "PartyPopper", color: "#FF2D55", essential: false, sortOrder: 7 },
  { id: "assinaturas", name: "Assinaturas", icon: "Repeat2", color: "#BF5AF2", essential: false, sortOrder: 8 },
  { id: "dividas", name: "Dívidas/Parcelas", icon: "CreditCard", color: "#FF6961", essential: true, sortOrder: 9 },
  { id: "pets", name: "Pets", icon: "PawPrint", color: "#FFD60A", essential: false, sortOrder: 10 },
  { id: "presentes", name: "Presentes", icon: "Gift", color: "#30D158", essential: false, sortOrder: 11 },
  { id: "outros", name: "Outros", icon: "CircleEllipsis", color: "#98989D", essential: false, sortOrder: 12 },
] as const;
