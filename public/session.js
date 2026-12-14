export const sessionKey = 'wizards:session:v1';
const same = (a, b) => a?.replaceAll('-', '') === b?.replaceAll('-', '');
export function allowedEquipment(lines, row) {
  if (row.values.Lado === 'Inimigo') return lines;
  const slots = lines.filter(line => /^slot\s*\d+$/i.test(line.values.Campo?.trim() ?? ''))
    .sort((a,b) => Number(a.values.Campo.match(/\d+/)[0])-Number(b.values.Campo.match(/\d+/)[0]))
    .filter(line => Number(line.values.Campo.match(/\d+/)[0]) <= 2).slice(0,2);
  return lines.filter(line => !/^slot\s*\d+$/i.test(line.values.Campo?.trim() ?? '') || slots.includes(line));
}
function migrateEquipment(selection) {
  const active = allowedEquipment(selection.lines, selection.row);
  if (active.length === selection.lines.length) return false;
  selection.retiredEquipment = [...(selection.retiredEquipment ?? []), ...selection.lines.filter(line => !active.includes(line))];
  selection.lines = active;
  return true;
}
export function newSelection(row, catalog) {
  const lines = allowedEquipment(catalog.lines.filter(line => line.values.Personagem?.some(id => same(id, row.id))), row);
  const initial = name => {
    const value = lines.find(line => line.values.Campo === name)?.values['Valor / descrição'] ?? row.values[name];
    return value !== '' && value != null && Number.isSafeInteger(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  };
  return structuredClone({
    row, lines,
    cards: catalog.cards, resources: {PV: initial('PV'), Escudos: initial('Escudos'), 'Faíscas': 1, 'Fumaça': 0}, portrait: '', selectedAt: new Date().toISOString()
  });
}
export function loadSession(storage) {
  const raw = storage.getItem(sessionKey);
  if (!raw) return {version: 1, character: null, enemy: null};
  const saved = JSON.parse(raw);
  if (saved?.version !== 1) throw Error('Formato de partida desconhecido.');
  for (const key of ['character', 'enemy']) {
    const item = saved[key];
    if (item && (!item.row?.id || !item.row.values || !Array.isArray(item.lines) || !Array.isArray(item.cards) || !item.resources || typeof item.resources !== 'object')) throw Error('A partida salva não pôde ser lida.');
  }
  let migrated = false;
  for (const key of ['character','enemy']) if (saved[key]) migrated = migrateEquipment(saved[key]) || migrated;
  if (migrated) saveSession(storage, saved);
  return saved;
}
export function saveSession(storage, session) {
  storage.setItem(sessionKey, JSON.stringify(session));
}
