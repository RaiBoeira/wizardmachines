export const sessionKey = 'wizards:session:v1';
const same = (a, b) => a?.replaceAll('-', '') === b?.replaceAll('-', '');
export function newSelection(row, catalog) {
  const lines = catalog.lines.filter(line => line.values.Personagem?.some(id => same(id, row.id)));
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
  return saved;
}
export function saveSession(storage, session) {
  storage.setItem(sessionKey, JSON.stringify(session));
}
