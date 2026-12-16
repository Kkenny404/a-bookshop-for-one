const shelf = {
  width: 6.8,
  depth: 1.15,
  tierHeight: 1.58,
  tiers: 3,
  side: 0.18,
  plank: 0.16,
  back: 0.14,
  breathingGap: 0.11,
};

const typeSizes = {
  book: { minWidth: 0.24, maxWidth: 0.46, minHeight: 1.08, maxHeight: 1.38, depth: 0.56 },
  notebook: { minWidth: 0.18, maxWidth: 0.28, minHeight: 1.0, maxHeight: 1.24, depth: 0.48 },
  stationery: { minWidth: 0.14, maxWidth: 0.18, minHeight: 0.88, maxHeight: 1.1, depth: 0.36 },
  tool: { minWidth: 0.09, maxWidth: 0.13, minHeight: 0.92, maxHeight: 1.12, depth: 0.3 },
};

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededUnit(seed) {
  return (hashString(seed) % 1000) / 1000;
}

function dimensionsFor(object) {
  if (object.dimensions) return object.dimensions;
  const size = typeSizes[object.type] || typeSizes.book;
  const a = seededUnit(`${object.id}:w`);
  const b = seededUnit(`${object.id}:h`);
  return {
    width: size.minWidth + (size.maxWidth - size.minWidth) * a,
    height: size.minHeight + (size.maxHeight - size.minHeight) * b,
    depth: size.depth,
  };
}

export function getShelfSpec() {
  return shelf;
}

export function packObjects(objects) {
  const interiorWidth = shelf.width - shelf.side * 2 - 0.34;
  const sorted = [...objects].map((object, dataIndex) => ({ object, dataIndex }));
  const categories = [];
  const categoryMap = new Map();

  sorted.forEach((entry) => {
    const category = entry.object.category;
    if (!categoryMap.has(category)) {
      const group = { category, entries: [] };
      categoryMap.set(category, group);
      categories.push(group);
    }
    categoryMap.get(category).entries.push(entry);
  });

  categories.forEach((group) => {
    group.entries.sort((a, b) => {
      const orderA = a.object.order ?? a.dataIndex;
      const orderB = b.object.order ?? b.dataIndex;
      return orderA - orderB || a.dataIndex - b.dataIndex;
    });
  });

  const packed = [];
  const labels = [];
  let tier = shelf.tiers - 1;
  let cursor = -interiorWidth / 2;
  const objectGap = 0.007;

  const nextTier = () => {
    tier -= 1;
    cursor = -interiorWidth / 2;
  };

  for (const group of categories) {
    const groupWidth =
      group.entries.reduce((sum, entry) => sum + dimensionsFor(entry.object).width, 0) +
      Math.max(0, group.entries.length - 1) * objectGap;

    if (cursor > -interiorWidth / 2 && cursor + shelf.breathingGap + Math.min(groupWidth, interiorWidth) > interiorWidth / 2) {
      nextTier();
    } else if (cursor > -interiorWidth / 2) {
      cursor += shelf.breathingGap;
    }

    if (tier < 0) break;

    labels.push({
      id: `label-${group.category}`,
      category: group.category,
      tier,
      x: cursor,
      y: tier * shelf.tierHeight + shelf.plank + 0.055,
      width: Math.min(groupWidth, interiorWidth),
    });

    for (const entry of group.entries) {
      const size = dimensionsFor(entry.object);
      if (cursor + size.width > interiorWidth / 2) {
        nextTier();
        if (tier < 0) break;
        labels.push({
          id: `label-${group.category}-${tier}`,
          category: group.category,
          tier,
          x: cursor,
          y: tier * shelf.tierHeight + shelf.plank + 0.055,
          width: Math.min(groupWidth, interiorWidth),
        });
      }

      const baseY = tier * shelf.tierHeight + shelf.plank + 0.02;
      packed.push({
        ...entry.object,
        dataIndex: entry.dataIndex,
        dimensions: size,
        tier,
        x: cursor + size.width / 2,
        y: baseY + size.height / 2,
        z: 0.025 + seededUnit(`${entry.object.id}:depth`) * 0.035,
      });
      cursor += size.width + objectGap;
    }
  }

  return { objects: packed, labels, shelf };
}
