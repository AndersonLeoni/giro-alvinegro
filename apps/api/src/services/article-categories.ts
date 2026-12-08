import { normalizeTitle } from './intelligence-text.js';

export function classifyArticleCategories(...parts: Array<string | null | undefined>): string[] {
  const text = normalizeTitle(parts.filter(Boolean).join(' '));
  const isFemale = /\b(feminino|feminina|brabas|braba|futebol feminino)\b/.test(text);
  const isYouth = /\b(sub ?(?:1[0-9]|2[0-3])|categorias de base|futebol de base|juniores|junior|copinha)\b/.test(text);
  const isMarket = /\b(mercado da bola|contrata|contratacao|negocia|negociacao|reforco|transferencia|renovacao|emprestimo|proposta|executivo|diretor|diretoria|estafe|acerto)\b/.test(text);
  const hasScore = /\b\d{1,2}\s*(?:a|x|×|-)\s*\d{1,2}\b/.test(text);
  const hasResult = hasScore || /\b(vence|venceu|vitoria|derrota|perdeu|eliminado|eliminada|empate|empatou|placar|classificou|classificacao|resultado)\b/.test(text);
  const isGame = hasResult || /\b(jogo|partida|confronto|rodada|brasileirao|libertadores|paulista|escalacao)\b/.test(text);
  const isBackstage = /\b(bastidor|vestiario|conselho|treino|treinamento)\b/.test(text);
  const isHistory = /\b(historia|historico|memoria|idolo|ex jogador|arquivo)\b/.test(text);

  const slugs: string[] = [];
  if (isFemale) slugs.push('futebol-feminino');
  else if (isYouth) slugs.push('categorias-de-base');
  else if (isMarket) slugs.push('mercado-da-bola');
  else if (isGame && hasResult) slugs.push('resultados');
  else if (isGame) slugs.push('jogos');
  else if (isBackstage) slugs.push('bastidores');
  else if (isHistory) slugs.push('historia');
  else slugs.push('clube');

  if (isFemale && isGame) slugs.push('jogos');
  if (isGame && hasResult) slugs.push('resultados');
  if (isGame && hasResult) slugs.push('jogos');
  if (isMarket && /\b(diretoria|presidente|clube|executivo)\b/.test(text)) slugs.push('clube');
  return [...new Set(slugs)];
}
