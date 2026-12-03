import type {
  Agent,
  AppAgent,
  AppMap,
  AppWeapon,
  ApiResponse,
  GameMap,
  Weapon,
} from './types';

const BASE_URL = 'https://valorant-api.com/v1';

/** Fetch JSON from the Valorant API with error handling. */
async function get<T>(path: string): Promise<ApiResponse<T>> {
  const response = await fetch(`${BASE_URL}${path}`);
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }
  return (await response.json()) as ApiResponse<T>;
}

/** Fetch a list of playable agents (raw API models). */
export async function fetchAgentsRaw(): Promise<Agent[]> {
  const json = await get<Agent>('/agents?isPlayableCharacter=true');
  return json.data.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

/** Fetch agents normalized to the app model. */
export async function fetchAgents(): Promise<AppAgent[]> {
  const raw = await fetchAgentsRaw();
  return raw.map((agent) => ({
    id: agent.uuid,
    name: agent.displayName,
    description: agent.description,
    icon: agent.displayIcon,
    portrait: agent.fullPortrait ?? agent.displayIcon,
    role: agent.role?.displayName ?? 'Unknown',
    roleIcon: agent.role?.displayIcon ?? '',
    abilities: agent.abilities.filter((a) => a.displayName),
  }));
}

/** Fetch maps normalized to the app model. */
export async function fetchMaps(): Promise<AppMap[]> {
  const raw = await get<GameMap>('/maps');
  return raw.data
    .filter((map) => map.narrativeDescription || map.tacticalDescription)
    .map((map) => ({
      id: map.uuid,
      name: map.displayName,
      description: map.narrativeDescription ?? map.tacticalDescription ?? 'No description available.',
      image: map.splash,
      coordinates: map.coordinates ?? '',
    }));
}

/** Human-readable weapon category, e.g. "EEquippableCategory::Rifle" -> "Rifle". */
function weaponCategory(category: string): string {
  return category.split('::').pop() ?? category;
}

/** Fetch weapons normalized to the app model. */
export async function fetchWeapons(): Promise<AppWeapon[]> {
  const raw = await get<Weapon>('/weapons');
  return raw.data
    .filter((weapon) => weapon.displayIcon)
    .map((weapon) => ({
      id: weapon.uuid,
      name: weapon.displayName,
      category: weaponCategory(weapon.category),
      icon: weapon.displayIcon,
      cost: weapon.shopData?.cost ?? 0,
      fireRate: weapon.weaponStats?.fireRate ?? 0,
      magazineSize: weapon.weaponStats?.magazineSize ?? 0,
    }));
}
