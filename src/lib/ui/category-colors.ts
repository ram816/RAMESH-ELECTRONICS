export interface CategoryVisualTheme {
  gradientBg: string;
  badgeBg: string;
  badgeText: string;
  borderAccent: string;
  iconBg: string;
  shortLabel: string;
}

const CATEGORY_THEMES: Record<string, CategoryVisualTheme> = {
  tv: {
    gradientBg: "from-[#1256A4] via-[#4F46E5] to-[#7C3AED]",
    badgeBg: "bg-[#EDE9FE]",
    badgeText: "text-[#5B21B6]",
    borderAccent: "border-[#C4B5FD]",
    iconBg: "bg-[#6D28D9]",
    shortLabel: "Smart TV",
  },
  "washing machine": {
    gradientBg: "from-[#0284C7] via-[#0D9488] to-[#059669]",
    badgeBg: "bg-[#CCFBF1]",
    badgeText: "text-[#115E59]",
    borderAccent: "border-[#99F6E4]",
    iconBg: "bg-[#0D9488]",
    shortLabel: "Laundry",
  },
  refrigerator: {
    gradientBg: "from-[#0369A1] via-[#0284C7] to-[#06B6D4]",
    badgeBg: "bg-[#E0F2FE]",
    badgeText: "text-[#075985]",
    borderAccent: "border-[#7DD3FC]",
    iconBg: "bg-[#0284C7]",
    shortLabel: "Cooling",
  },
  ac: {
    gradientBg: "from-[#047857] via-[#10B981] to-[#14B8A6]",
    badgeBg: "bg-[#D1FAE5]",
    badgeText: "text-[#065F46]",
    borderAccent: "border-[#6EE7B7]",
    iconBg: "bg-[#059669]",
    shortLabel: "Air Conditioning",
  },
  microwave: {
    gradientBg: "from-[#C2410C] via-[#EA580C] to-[#F59E0B]",
    badgeBg: "bg-[#FFEDD5]",
    badgeText: "text-[#9A3412]",
    borderAccent: "border-[#FDBA74]",
    iconBg: "bg-[#EA580C]",
    shortLabel: "Kitchen",
  },
};

export function getCategoryTheme(category: string): CategoryVisualTheme {
  const key = category.trim().toLowerCase();
  return (
    CATEGORY_THEMES[key] || {
      gradientBg: "from-[#BE123C] via-[#E11D48] to-[#F97316]",
      badgeBg: "bg-[#FFE4E6]",
      badgeText: "text-[#9F1239]",
      borderAccent: "border-[#FDA4AF]",
      iconBg: "bg-[#E11D48]",
      shortLabel: category || "Appliance",
    }
  );
}
