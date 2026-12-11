const WEIGHTS = ["Delicate", "Everyday", "Festive", "Statement"];

function weightRank(weight) {
  const index = WEIGHTS.indexOf(weight);
  return index < 0 ? 1 : index;
}

function byLightness(list) {
  return [...list].sort((a, b) => weightRank(a.weight) - weightRank(b.weight));
}

function ensure(picked, piece) {
  if (picked.some((item) => item.id === piece.id)) return picked;
  if (picked.length < 8) return picked.concat(piece);
  const next = picked.slice(0, 7);
  next.push(piece);
  return next;
}

function withPartners(picked, all) {
  const result = picked.slice();
  picked.forEach((piece) => {
    if (!piece.setWith) return;
    const partner = all.find((item) => item.id === piece.setWith);
    if (!partner || result.some((item) => item.id === partner.id)) return;
    const index = result.findIndex((item) => item.id === piece.id);
    if (result.length < 8) {
      result.splice(index + 1, 0, partner);
      return;
    }
    const last = result.length - 1;
    if (result[last].id !== piece.id) result[last] = partner;
  });
  return result.slice(0, 8);
}

function shortlist(pieces, lastIds, tone) {
  const list = (pieces || []).filter((piece) => piece && piece.id);
  const last = new Set(lastIds || []);
  if (!list.length) return [];
  if (list.length <= 8) return withPartners(list.slice(), list).slice(0, 8);
  const ranked = [...list].sort((a, b) => {
    const score = (piece) => (last.has(piece.id) ? 10 : 0) + weightRank(piece.weight) - metalScore(piece.metal, tone) * 3;
    return score(a) - score(b);
  });
  const picked = [];
  const seen = new Set();
  ranked.forEach((piece) => {
    if (picked.length >= 8 || seen.has(piece.category)) return;
    picked.push(piece);
    seen.add(piece.category);
  });
  const partnered = withPartners(picked, list);
  const light = byLightness(list)[0];
  const heavy = byLightness(list)[list.length - 1];
  const ready = ensure(ensure(partnered, light), heavy);
  ranked.forEach((piece) => {
    if (ready.length >= 8 || ready.some((item) => item.id === piece.id)) return;
    ready.push(piece);
  });
  return ready.slice(0, 8);
}

function metalScore(metal, tone) {
  if (tone === "warm") return metal === "Gold" || metal === "Rose gold" ? 2 : 0;
  if (tone === "cool") return metal === "Silver" ? 2 : 0;
  return 1;
}

function heaviest(pieces) {
  return pieces.reduce((best, piece) => (weightRank(piece.weight) > weightRank(best.weight) ? piece : best));
}

function fillPartner(combo, all) {
  const next = combo.slice();
  combo.forEach((piece) => {
    if (!piece.setWith) return;
    const partner = all.find((item) => item.id === piece.setWith);
    if (!partner || next.some((item) => item.category === partner.category || item.id === partner.id)) return;
    next.push(partner);
  });
  return next;
}

function sentence(pieces, tone) {
  const metal = pieces[0].metal;
  if (tone === "warm") return metal + " with this warm color.";
  if (tone === "cool") return metal + " with this cool color.";
  return metal + " with this color.";
}

function alternate(ranked, combo) {
  const primary = heaviest(combo);
  const other = ranked.find((piece) => {
    if (combo.some((item) => item.id === piece.id)) return false;
    return weightRank(piece.weight) !== weightRank(primary.weight);
  });
  return other ? [other] : null;
}

function choose(pieces, tone) {
  const list = pieces || [];
  if (!list.length) return null;
  if (list.length === 1) {
    return {
      pieces: [list[0]],
      onePiece: true,
      alt: null,
      sentence: sentence(list, tone),
      onPhone: true
    };
  }
  const ranked = [...list].sort((a, b) => metalScore(b.metal, tone) - metalScore(a.metal, tone));
  const first = ranked[0];
  const second = ranked.find((piece) => piece.category !== first.category) || null;
  const combo = fillPartner(second ? [first, second] : [first], list);
  return {
    pieces: combo,
    onePiece: false,
    alt: alternate(ranked, combo),
    sentence: sentence(combo, tone),
    onPhone: true
  };
}

function describeCombo(pieces, tone) {
  if (!pieces || !pieces.length || !pieces[0] || !pieces[0].metal) return "";
  return sentence(pieces, tone);
}

function swapPiece(combo, chosen) {
  if (!chosen || !combo) return combo || [];
  let replaced = false;
  return combo.map((current) => {
    if (replaced || !current || current.category !== chosen.category || current.id === chosen.id) return current;
    replaced = true;
    return chosen;
  });
}

function replacePiece(combo, pool, id) {
  const current = combo.find((piece) => piece.id === id);
  if (!current) return { pieces: combo, last: false };
  const next = (pool || []).find((piece) => piece.category === current.category && !combo.some((item) => item.id === piece.id));
  if (!next) return { pieces: combo, last: true };
  return {
    pieces: combo.map((piece) => (piece.id === id ? next : piece)),
    last: false
  };
}

function changeLine(shownPieces, allPieces) {
  const categories = [];
  const shown = Array.isArray(shownPieces) ? shownPieces : [];
  const all = Array.isArray(allPieces) ? allPieces : [];
  shown.forEach((current) => {
    if (!current || !current.category || categories.includes(current.category)) return;
    if (all.some((item) => item && item.category === current.category && item.id !== current.id)) categories.push(current.category);
  });
  if (categories.length === 1) return { label: "Choose different " + String(categories[0]).toLowerCase(), category: categories[0] };
  if (categories.length > 1) return { label: "Choose a different piece", category: "" };
  return null;
}

function filterPieces(pieces, query, chips) {
  const text = (query || "").trim().toLowerCase();
  const selected = chips || [];
  return (pieces || []).filter((piece) => {
    if (!piece || typeof piece.name !== "string") return false;
    const haystack = (piece.name + " " + (piece.note || "")).toLowerCase();
    if (text && !haystack.includes(text)) return false;
    if (!selected.length) return true;
    return selected.some((chip) => piece.metal === chip || piece.category === chip);
  });
}

module.exports = {
  weightRank,
  shortlist,
  choose,
  replacePiece,
  describeCombo,
  swapPiece,
  changeLine,
  filterPieces,
  metalScore
};
