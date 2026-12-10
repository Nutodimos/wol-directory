import {
  BookOpen,
  Building2,
  Calculator,
  Camera,
  Car,
  ClipboardList,
  Code2,
  Hammer,
  HeartPulse,
  Layers,
  Megaphone,
  PaintRoller,
  Palette,
  Scale,
  Scissors,
  Shirt,
  Sparkles,
  Tag,
  Truck,
  UtensilsCrossed,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

const EXACT_CATEGORY_ICONS: Record<string, LucideIcon> = {
  "catering & baking": UtensilsCrossed,
  "tailoring & fashion": Shirt,
  "hair & beauty": Scissors,
  "electrical & solar": Zap,
  plumbing: Wrench,
  "ac & refrigeration": Wind,
  "carpentry & furniture": Hammer,
  "painting & screeding": PaintRoller,
  "auto mechanic": Car,
  "cleaning & laundry": Sparkles,
  "logistics & dispatch": Truck,
  "photography & video": Camera,
  "design & branding": Palette,
  "software & tech": Code2,
  "accounting & finance": Calculator,
  "marketing & media": Megaphone,
  "education & tutoring": BookOpen,
  "real estate & consulting": Building2,
  "legal & compliance": Scale,
  "healthcare & wellness": HeartPulse,
  "admin & operations": ClipboardList,
  "tiling & masonry": Layers,
};

const KEYWORD_CATEGORY_ICONS: Array<[RegExp, LucideIcon]> = [
  [/hair|barber|salon|beauty|makeup|lash|nail|braid|wig|spa/i, Scissors],
  [/cater|bak|cake|food|chef|cook|pastry|small chops|grill/i, UtensilsCrossed],
  [/tailor|fashion|cloth|sew|dress|apparel|shoe|cobbler|bag/i, Shirt],
  [/electr|solar|inverter|cctv|wiring/i, Zap],
  [/plumb|pipe|borehole|water/i, Wrench],
  [/ac\b|air\s*cond|refrig|fridge|hvac|cool/i, Wind],
  [/carpent|furnit|wood|cabinet|upholster/i, Hammer],
  [/paint|screed|pop\b|wallpaper|decor/i, PaintRoller],
  [/auto|mechanic|car\b|panel|tyre|tire|vehicle/i, Car],
  [/clean|laundry|dry\s*clean|fumigat|janitor|wash/i, Sparkles],
  [/logistic|dispatch|deliver|driver|haulage|moving|courier/i, Truck],
  [/photo|video|film|media|drone|cinemat|dj\b|mc\b/i, Camera],
  [/design|brand|graphic|ui|ux|illustr|print/i, Palette],
  [/softwar|tech|dev|web|app|it\b|data|cyber|network|engineer/i, Code2],
  [/account|financ|tax|audit|bookkeep|bank/i, Calculator],
  [/market|social|pr\b|advert|copywrit|sales/i, Megaphone],
  [/educat|tutor|teach|coach|lesson|music|train/i, BookOpen],
  [/real\s*estate|propert|consult|architect|survey/i, Building2],
  [/legal|law|attorney|barrister|compliance/i, Scale],
  [/health|medic|nurse|doctor|pharm|fitness|wellness|therap/i, HeartPulse],
  [/admin|operat|hr\b|virtual\s*assist|project\s*manag/i, ClipboardList],
  [/til|mason|brick|concret|construct|weld/i, Layers],
];

export function resolveCategoryIcon(category: string): LucideIcon {
  const normalized = category.trim().toLowerCase();
  if (!normalized) return Tag;

  const exact = EXACT_CATEGORY_ICONS[normalized];
  if (exact) return exact;

  for (const [pattern, Icon] of KEYWORD_CATEGORY_ICONS) {
    if (pattern.test(normalized)) {
      return Icon;
    }
  }

  // Neutral fallback so custom categories never display an unrelated tool icon
  return Tag;
}

interface CategoryIconProps {
  category: string;
  className?: string;
}

export function CategoryIcon({
  category,
  className = "h-3.5 w-3.5",
}: CategoryIconProps) {
  const Icon = resolveCategoryIcon(category);
  return <Icon aria-hidden="true" className={className} />;
}
