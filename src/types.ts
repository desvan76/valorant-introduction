/** Shared shape of every valorant-api.com response. */
export interface ApiResponse<T> {
  status: number;
  data: T[];
}

export interface Role {
  displayName: string;
  description: string | null;
  displayIcon: string | null;
}

export interface Ability {
  slot: string;
  displayName: string | null;
  description: string | null;
  displayIcon: string | null;
}

export interface Agent {
  uuid: string;
  displayName: string;
  description: string;
  developerName: string;
  displayIcon: string;
  fullPortrait: string | null;
  background: string | null;
  role: Role | null;
  abilities: Ability[];
}

export interface GameMap {
  uuid: string;
  displayName: string;
  narrativeDescription: string | null;
  tacticalDescription: string | null;
  displayIcon: string;
  splash: string;
  coordinates: string | null;
}

export interface ShopData {
  cost: number | null;
}

export interface WeaponStats {
  fireRate: number | null;
  magazineSize: number | null;
  equipTimeSeconds: number | null;
  reloadTimeSeconds: number | null;
  firstBulletAccuracy: number | null;
}

export interface Weapon {
  uuid: string;
  displayName: string;
  category: string;
  displayIcon: string;
  shopData: ShopData | null;
  weaponStats: WeaponStats | null;
}

/** Normalized app models (simpler than the raw API objects). */
export interface AppAgent {
  id: string;
  name: string;
  description: string;
  icon: string;
  portrait: string;
  role: string;
  roleIcon: string;
  abilities: Ability[];
}

export interface AppMap {
  id: string;
  name: string;
  description: string;
  image: string;
  coordinates: string;
}

export interface AppWeapon {
  id: string;
  name: string;
  category: string;
  icon: string;
  cost: number;
  fireRate: number;
  magazineSize: number;
}
