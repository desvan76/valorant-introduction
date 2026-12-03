import { fetchAgents, fetchMaps, fetchWeapons } from './api';
import type { AppAgent, AppMap, AppWeapon } from './types';
import { cached, escapeHtml, formatCredits, parseRiotText, qs, refreshIcons, withFallback } from './utils';
import { initIcons } from './icons';

type View = 'home' | 'agents' | 'maps' | 'weapons';

const app = qs<HTMLElement>('#app');
const nav = qs<HTMLElement>('#main-nav');
const menuToggle = qs<HTMLButtonElement>('#menu-toggle');
const overlay = qs<HTMLElement>('#modal-overlay');
const modal = qs<HTMLElement>('#modal');

let agents: AppAgent[] = [];
let maps: AppMap[] = [];
let weapons: AppWeapon[] = [];

/* ================= Templates ================= */

function loadingTemplate(label: string): string {
  return `
    <div class="loading">
      <div class="spinner" role="status" aria-label="Loading"></div>
      <p>Loading ${escapeHtml(label)}...</p>
    </div>`;
}

function emptyTemplate(title: string, message: string): string {
  return `
    <div class="empty-state">
      <i data-lucide="shield-question"></i>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(message)}</p>
    </div>`;
}

function errorTemplate(message: string): string {
  return `
    <div class="error-state">
      <i data-lucide="x"></i>
      <h3>Something went wrong</h3>
      <p>${escapeHtml(message)}</p>
      <button class="btn btn-primary retry-btn" data-retry>
        <i data-lucide="refresh-cw"></i> Try again
      </button>
    </div>`;
}

function agentCard(agent: AppAgent): string {
  return `
    <article class="card agent-card clickable" data-agent-id="${agent.id}">
      <div class="card-media agent-media">
        <img src="${agent.portrait}" alt="${escapeHtml(agent.name)}" loading="lazy">
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(agent.name)}</h3>
        <div class="role-block">
          ${agent.roleIcon ? `<img class="role-icon" src="${agent.roleIcon}" alt="" onerror="this.remove()">` : ''}
          <span class="role-name">${escapeHtml(agent.role)}</span>
        </div>
      </div>
    </article>`;
}

function mapCard(map: AppMap): string {
  return `
    <article class="card">
      <div class="card-media">
        <img src="${map.image}" alt="${escapeHtml(map.name)}" loading="lazy">
      </div>
      <div class="card-body">
        <p class="card-sub">${escapeHtml(map.coordinates)}</p>
        <h3 class="card-title">${escapeHtml(map.name)}</h3>
        <p class="card-desc">${escapeHtml(map.description)}</p>
      </div>
    </article>`;
}

function weaponCard(weapon: AppWeapon): string {
  return `
    <article class="card">
      <div class="card-media weapon-media">
        <img src="${weapon.icon}" alt="${escapeHtml(weapon.name)}" loading="lazy">
      </div>
      <div class="card-body">
        <p class="card-sub">${escapeHtml(weapon.category)}</p>
        <h3 class="card-title" style="font-size:0.95rem">${escapeHtml(weapon.name)}</h3>
        <div class="weapon-stats">
          <div class="weapon-stat"><b>${formatCredits(weapon.cost)}</b><span>Credits</span></div>
          <div class="weapon-stat"><b>${weapon.magazineSize || '-'}</b><span>Mag</span></div>
          <div class="weapon-stat"><b>${weapon.fireRate ? weapon.fireRate.toFixed(1) : '-'}</b><span>RPS</span></div>
        </div>
      </div>
    </article>`;
}

function sectionHead(title: string, moreHref?: string, moreLabel?: string): string {
  return `
    <div class="section-head">
      <h2 class="section-title">${escapeHtml(title)}</h2>
      ${moreHref ? `<a class="section-more" href="#${moreHref}">${escapeHtml(moreLabel ?? 'View all')} <i data-lucide="chevron-right"></i></a>` : ''}
    </div>`;
}

/* ================= Views ================= */

function homeView(): string {
  return `
    <section class="hero">
      <div class="container">
        <p class="hero-eyebrow">A 5v5 character-based tactical shooter</p>
        <h1>Defy the limits. <em>Blend</em> your style.</h1>
        <p>
          Valorant is a competitive tactical shooter where precise gunplay meets unique agent
          abilities. Creativity is your greatest weapon.
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#/agents"><i data-lucide="users"></i> Meet the agents</a>
          <a class="btn btn-outline" href="#/maps"><i data-lucide="map"></i> Explore maps</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        ${sectionHead('Featured agents', '/agents', 'View all agents')}
        <div class="grid grid-4" id="featured-agents">${loadingTemplate('agents')}</div>
      </div>
    </section>

    <section class="section" style="background:var(--bg-alt)">
      <div class="container">
        ${sectionHead('Featured maps', '/maps', 'View all maps')}
        <div class="grid grid-3" id="featured-maps">${loadingTemplate('maps')}</div>
      </div>
    </section>

    <section class="section">
      <div class="container about-grid">
        <div class="about-text">
          <h3>About <span>Valorant</span></h3>
          <p>
            Released by Riot Games in 2020, Valorant mixes precise, lethal gunplay with agent
            abilities that create tactical opportunities for every playstyle.
          </p>
          <p>
            Two teams of five compete over rounds: attackers plant the Spike, defenders stop
            them. Every round is a fresh duel of aim, timing, and strategy.
          </p>
          <a class="btn btn-primary" href="#/weapons"><i data-lucide="swords"></i> Browse weapons</a>
        </div>
        <div class="stats">
          <div class="stat"><div class="stat-value" id="stat-agents">-</div><div class="stat-label">Agents</div></div>
          <div class="stat"><div class="stat-value" id="stat-maps">-</div><div class="stat-label">Maps</div></div>
          <div class="stat"><div class="stat-value" id="stat-weapons">-</div><div class="stat-label">Weapons</div></div>
          <div class="stat"><div class="stat-value">5v5</div><div class="stat-label">Tactical</div></div>
        </div>
      </div>
    </section>`;
}

function agentsView(): string {
  return `
    <section class="section">
      <div class="container">
        ${sectionHead('Agents')}
        <div class="toolbar">
          <div class="search-box">
            <i data-lucide="search"></i>
            <input type="search" id="agent-search" placeholder="Search agents by name..." autocomplete="off">
          </div>
          <div class="filter-chips" id="role-filters"></div>
        </div>
        <div class="grid grid-4" id="agents-grid"></div>
      </div>
    </section>`;
}

function mapsView(): string {
  return `
    <section class="section">
      <div class="container">
        ${sectionHead('Maps')}
        <div class="grid grid-3" id="maps-grid">${loadingTemplate('maps')}</div>
      </div>
    </section>`;
}

function weaponsView(): string {
  return `
    <section class="section">
      <div class="container">
        ${sectionHead('Weapons')}
        <div class="toolbar">
          <div class="filter-chips" id="weapon-filters"></div>
        </div>
        <div class="grid grid-4" id="weapons-grid">${loadingTemplate('weapons')}</div>
      </div>
    </section>`;
}

/* ================= Data loading ================= */

async function loadAgents(): Promise<AppAgent[]> {
  return cached('agents', fetchAgents);
}

async function loadMaps(): Promise<AppMap[]> {
  return cached('maps', fetchMaps);
}

async function loadWeapons(): Promise<AppWeapon[]> {
  return cached('weapons', fetchWeapons);
}

function renderGrid(grid: HTMLElement, items: string[], emptyTitle: string, emptyMsg: string): void {
  grid.innerHTML = items.length ? items.join('') : emptyTemplate(emptyTitle, emptyMsg);
  grid.querySelectorAll<HTMLImageElement>('img').forEach(withFallback);
  refreshIcons();
}

async function renderHome(): Promise<void> {
  const grid = qs('#featured-agents');
  const mapsGrid = qs('#featured-maps');
  try {
    const [agentList, mapList, weaponList] = await Promise.all([
      loadAgents(),
      loadMaps(),
      loadWeapons(),
    ]);
    agents = agentList;
    maps = mapList;
    weapons = weaponList;

    const featured = agents.filter((a) => ['Jett', 'Sage', 'Phoenix', 'Omen', 'Killjoy', 'Reyna'].includes(a.name)).slice(0, 4);
    const list = (featured.length ? featured : agents.slice(0, 4)).map(agentCard);
    renderGrid(grid, list, 'No agents found', 'The agent list is empty.');

    const mapsList = maps.slice(0, 3).map(mapCard);
    renderGrid(mapsGrid, mapsList, 'No maps found', 'The map list is empty.');

    qs('#stat-agents').textContent = String(agents.length);
    qs('#stat-maps').textContent = String(maps.length);
    qs('#stat-weapons').textContent = String(weapons.length);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    grid.innerHTML = errorTemplate(message);
    mapsGrid.innerHTML = '';
    bindRetry();
  }
  grid.querySelectorAll<HTMLImageElement>('img').forEach(withFallback);
}

let roleFilter = 'all';
let agentQuery = '';
let weaponFilter = 'all';

function filteredAgents(): AppAgent[] {
  return agents.filter((agent) => {
    const matchesQuery = agent.name.toLowerCase().includes(agentQuery);
    const matchesRole = roleFilter === 'all' || agent.role === roleFilter;
    return matchesQuery && matchesRole;
  });
}

function renderAgentList(): void {
  const grid = qs('#agents-grid');
  const list = filteredAgents().map(agentCard);
  renderGrid(grid, list, 'No agents found', 'Try a different name or role filter.');
}

function renderRoleFilters(): void {
  const roles = ['all', ...Array.from(new Set(agents.map((a) => a.role)))];
  const box = qs('#role-filters');
  box.innerHTML = roles
    .map(
      (role) =>
        `<button class="chip ${role === roleFilter ? 'active' : ''}" data-role="${escapeHtml(role)}">${escapeHtml(role === 'all' ? 'All roles' : role)}</button>`
    )
    .join('');
  box.querySelectorAll<HTMLButtonElement>('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      roleFilter = chip.dataset.role ?? 'all';
      renderRoleFilters();
      renderAgentList();
    });
  });
}

function renderWeaponFilters(): void {
  const order = ['all', 'Rifle', 'Sidearm', 'SMG', 'Shotgun', 'Sniper', 'Heavy', 'Melee'];
  const categories = ['all', ...Array.from(new Set(weapons.map((w) => w.category)))];
  categories.sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const box = qs('#weapon-filters');
  box.innerHTML = categories
    .map(
      (cat) =>
        `<button class="chip ${cat === weaponFilter ? 'active' : ''}" data-category="${escapeHtml(cat)}">${escapeHtml(cat === 'all' ? 'All weapons' : cat)}</button>`
    )
    .join('');
  box.querySelectorAll<HTMLButtonElement>('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      weaponFilter = chip.dataset.category ?? 'all';
      renderWeaponFilters();
      renderWeaponList();
    });
  });
}

function renderWeaponList(): void {
  const grid = qs('#weapons-grid');
  const list = weapons
    .filter((weapon) => weaponFilter === 'all' || weapon.category === weaponFilter)
    .map(weaponCard);
  renderGrid(grid, list, 'No weapons found', 'Try a different category.');
}

async function renderAgents(): Promise<void> {
  try {
    agents = await loadAgents();
    renderRoleFilters();
    renderAgentList();
    const search = qs<HTMLInputElement>('#agent-search');
    search.addEventListener('input', () => {
      agentQuery = search.value.trim().toLowerCase();
      renderAgentList();
    });
    gridClickAgents();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    qs('#agents-grid').innerHTML = errorTemplate(message);
    bindRetry();
  }
}

async function renderMaps(): Promise<void> {
  const grid = qs('#maps-grid');
  try {
    maps = await loadMaps();
    const list = maps.map(mapCard);
    renderGrid(grid, list, 'No maps found', 'The map list is empty.');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    grid.innerHTML = errorTemplate(message);
    bindRetry();
  }
}

async function renderWeapons(): Promise<void> {
  try {
    weapons = await loadWeapons();
    renderWeaponFilters();
    renderWeaponList();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    qs('#weapons-grid').innerHTML = errorTemplate(message);
    bindRetry();
  }
}

function bindRetry(): void {
  const retry = document.querySelector<HTMLButtonElement>('[data-retry]');
  retry?.addEventListener('click', () => {
    sessionStorage.clear();
    route();
  });
}

/* ================= Agent details modal ================= */

function openAgentModal(agent: AppAgent): void {
  const abilities = agent.abilities
    .filter((a) => a.displayName)
    .map(
      (a) => `
      <div class="ability">
        ${a.displayIcon ? `<img src="${a.displayIcon}" alt="" onerror="this.remove()">` : ''}
        <div>
          <h4>${escapeHtml(a.slot)} &mdash; ${escapeHtml(a.displayName ?? '')}</h4>
          <p>${parseRiotText(a.description ?? 'No description available.')}</p>
        </div>
      </div>`
    )
    .join('');

  modal.innerHTML = `
    <button class="modal-close" data-modal-close aria-label="Close"><i data-lucide="x"></i></button>
    <div class="modal-hero agent-modal-hero">
      <img src="${agent.portrait}" alt="${escapeHtml(agent.name)}">
      <div class="agent-modal-info">
        <h2 id="modal-title">${escapeHtml(agent.name)}</h2>
        <div class="role-block">
          ${agent.roleIcon ? `<img class="role-icon" src="${agent.roleIcon}" alt="" onerror="this.remove()">` : ''}
          <span class="role-name">${escapeHtml(agent.role)}</span>
        </div>
      </div>
    </div>
    <div class="modal-body">
      <p>${parseRiotText(agent.description)}</p>
      <h3 class="card-title" style="margin-bottom:0.75rem">Abilities</h3>
      <div class="abilities">${abilities || emptyTemplate('No abilities', 'This agent has no ability data.')}</div>
    </div>`;

  overlay.hidden = false;
  modal.querySelector('img') && withFallback(modal.querySelector('img') as HTMLImageElement);
  refreshIcons();
  qs('[data-modal-close]', modal).addEventListener('click', closeModal);
}

function closeModal(): void {
  overlay.hidden = true;
}

overlay.addEventListener('click', (e) => {
  if (e.target === overlay) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

function gridClickAgents(): void {
  const grid = qs('#agents-grid');
  grid.addEventListener('click', (e) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-agent-id]');
    if (!card) return;
    const agent = agents.find((a) => a.id === card.dataset.agentId);
    if (agent) openAgentModal(agent);
  });
}

/* ================= Router ================= */

const routes: Record<View, { title: string; html: () => string; render: () => Promise<void> | void }> = {
  home: { title: 'Valorant Introduction', html: homeView, render: renderHome },
  agents: { title: 'Agents | Valorant Introduction', html: agentsView, render: renderAgents },
  maps: { title: 'Maps | Valorant Introduction', html: mapsView, render: renderMaps },
  weapons: { title: 'Weapons | Valorant Introduction', html: weaponsView, render: renderWeapons },
};

function currentView(): View {
  const hash = location.hash.replace('#/', '');
  return hash in routes ? (hash as View) : 'home';
}

function setActiveNav(view: View): void {
  nav.querySelectorAll('a').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === view);
  });
}

function route(): void {
  const view = currentView();
  const routeDef = routes[view];
  document.title = routeDef.title;
  setActiveNav(view);
  app.innerHTML = `<div class="view-enter">${routeDef.html()}</div>`;
  refreshIcons();
  void routeDef.render();
  closeModal();
  window.scrollTo(0, 0);
}

/* ================= Boot ================= */

window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', () => {
  initIcons();
  route();
});

menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

nav.addEventListener('click', () => {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
});
