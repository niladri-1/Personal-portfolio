import { Award, Briefcase, Code2, Globe, GraduationCap, Star, Users } from "lucide-react";

export const ACHIEVEMENT_ICONS = {
  code: Code2,
  briefcase: Briefcase,
  graduation: GraduationCap,
  award: Award,
  globe: Globe,
  users: Users,
  star: Star,
};

const ACHIEVEMENT_LABELS = {
  code: "Code",
  briefcase: "Briefcase",
  graduation: "Graduation cap",
  award: "Award",
  globe: "Globe",
  users: "People",
  star: "Star",
};

export const ACHIEVEMENT_OPTIONS = Object.entries(ACHIEVEMENT_ICONS).map(([value, Icon]) => ({
  value,
  label: ACHIEVEMENT_LABELS[value],
  icon: <Icon className="w-4 h-4" />,
}));
