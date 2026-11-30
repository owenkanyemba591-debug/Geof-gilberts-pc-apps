declare module 'lucide-react' {
  import React = require('react');

  type IconProps = React.SVGProps<SVGSVGElement> & {
    size?: number | string;
    absoluteStrokeWidth?: boolean;
  };
  type LucideIcon = React.FC<IconProps>;

  export const ArrowDownRight: LucideIcon;
  export const ArrowRight: LucideIcon;
  export const BarChart3: LucideIcon;
  export const Bell: LucideIcon;
  export const BookOpen: LucideIcon;
  export const Bot: LucideIcon;
  export const Brain: LucideIcon;
  export const Calendar: LucideIcon;
  export const CalendarDays: LucideIcon;
  export const Check: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const CheckSquare: LucideIcon;
  export const ChevronLeft: LucideIcon;
  export const ChevronRight: LucideIcon;
  export const Circle: LucideIcon;
  export const Clock3: LucideIcon;
  export const Compass: LucideIcon;
  export const Database: LucideIcon;
  export const DollarSign: LucideIcon;
  export const Download: LucideIcon;
  export const Edit2: LucideIcon;
  export const Flag: LucideIcon;
  export const FlaskConical: LucideIcon;
  export const FolderKanban: LucideIcon;
  export const FolderOpen: LucideIcon;
  export const Heart: LucideIcon;
  export const Image: LucideIcon;
  export const Lightbulb: LucideIcon;
  export const Link2: LucideIcon;
  export const Menu: LucideIcon;
  export const NotebookPen: LucideIcon;
  export const Palette: LucideIcon;
  export const Plus: LucideIcon;
  export const Quote: LucideIcon;
  export const Search: LucideIcon;
  export const Send: LucideIcon;
  export const Settings: LucideIcon;
  export const Shield: LucideIcon;
  export const Sparkles: LucideIcon;
  export const Star: LucideIcon;
  export const Tag: LucideIcon;
  export const Target: LucideIcon;
  export const Trash2: LucideIcon;
  export const TrendingDown: LucideIcon;
  export const TrendingUp: LucideIcon;
  export const Upload: LucideIcon;
  export const User: LucideIcon;
  export const Wallet: LucideIcon;
  export const X: LucideIcon;
}