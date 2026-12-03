import {
  createIcons,
  Search,
  Menu,
  X,
  Crosshair,
  Map as MapIcon,
  Users,
  Swords,
  ShieldQuestion,
  RefreshCw,
  ChevronRight,
  type Icons,
} from 'lucide';

const iconMap: Icons = {
  search: Search,
  menu: Menu,
  x: X,
  crosshair: Crosshair,
  map: MapIcon,
  users: Users,
  swords: Swords,
  'shield-question': ShieldQuestion,
  'refresh-cw': RefreshCw,
  'chevron-right': ChevronRight,
};

/** Replace every <i data-lucide="..."> element in the document with an SVG icon. */
export function initIcons(): void {
  createIcons({ icons: iconMap });
}
