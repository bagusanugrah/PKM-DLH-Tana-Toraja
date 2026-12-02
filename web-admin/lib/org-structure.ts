export type OrgRelationType = 'line' | 'staff';

export type OrgAccentColor = 'emerald' | 'teal' | 'blue' | 'amber' | 'slate';

export interface PejabatNode {
  id: string;
  jabatan: string;
  nama: string;
  sublabel?: string;
  parentId: string | null;
  relationType: OrgRelationType;
  accent: OrgAccentColor;
}

export const DEFAULT_ORG_STRUCTURE: PejabatNode[] = [
  {
    id: 'jab_kadis',
    jabatan: 'Kepala Dinas',
    nama: 'Ir. Yulius Sampe Rante, M.Si',
    sublabel: '',
    parentId: null,
    relationType: 'line',
    accent: 'emerald',
  },
  {
    id: 'jab_sekdis',
    jabatan: 'Sekretaris Dinas',
    nama: 'Dra. Maria Pongtiku',
    sublabel: '',
    parentId: 'jab_kadis',
    relationType: 'line',
    accent: 'teal',
  },
  {
    id: 'jab_subbag_umum',
    jabatan: 'Subbagian Umum & Kepegawaian',
    nama: '',
    sublabel: 'Kesekretariatan',
    parentId: 'jab_sekdis',
    relationType: 'staff',
    accent: 'slate',
  },
  {
    id: 'jab_bidang_sampah',
    jabatan: 'Bidang Pengelolaan Sampah & Limbah B3',
    nama: 'Markus Tandi, S.T., M.Env',
    sublabel: 'Kepala Bidang',
    parentId: 'jab_sekdis',
    relationType: 'line',
    accent: 'blue',
  },
  {
    id: 'jab_seksi_sampah',
    jabatan: 'Seksi Pengurangan & Pemanfaatan Sampah',
    nama: '',
    sublabel: '',
    parentId: 'jab_bidang_sampah',
    relationType: 'line',
    accent: 'blue',
  },
  {
    id: 'jab_bidang_pencemaran',
    jabatan: 'Bidang Pengendalian Pencemaran & Kerusakan Lingkungan',
    nama: 'Elisabeth Rombe, S.Hut',
    sublabel: 'Kepala Bidang',
    parentId: 'jab_sekdis',
    relationType: 'line',
    accent: 'emerald',
  },
  {
    id: 'jab_seksi_pencemaran',
    jabatan: 'Seksi Pemantauan Kualitas Air, Udara & Tanah',
    nama: '',
    sublabel: '',
    parentId: 'jab_bidang_pencemaran',
    relationType: 'line',
    accent: 'emerald',
  },
  {
    id: 'jab_bidang_penaatan',
    jabatan: 'Bidang Penaatan & Peningkatan Kapasitas Lingkungan Hidup',
    nama: 'Yohanis Salusu, S.Sos',
    sublabel: 'Kepala Bidang',
    parentId: 'jab_sekdis',
    relationType: 'line',
    accent: 'amber',
  },
  {
    id: 'jab_seksi_penaatan',
    jabatan: 'Seksi Pengaduan & Penyelesaian Sengketa',
    nama: '',
    sublabel: '',
    parentId: 'jab_bidang_penaatan',
    relationType: 'line',
    accent: 'amber',
  },
];

const VALID_ACCENTS = new Set<OrgAccentColor>(['emerald', 'teal', 'blue', 'amber', 'slate']);

export function normalizeOrgNodes(raw: unknown): PejabatNode[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_ORG_STRUCTURE.map((n) => ({ ...n }));
  }

  const hasExplicitHierarchy = raw.some(
    (item) => item && typeof item === 'object' && 'id' in item && typeof (item as { id?: unknown }).id === 'string'
  );

  const normalized: PejabatNode[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const jabatan = typeof obj.jabatan === 'string' ? obj.jabatan.trim() : '';
    const nama = typeof obj.nama === 'string' ? obj.nama.trim() : '';
    if (!jabatan && !nama) continue;

    let id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `org_${i + 1}`;
    while (usedIds.has(id)) {
      id = `${id}_${i + 1}`;
    }
    usedIds.add(id);

    const sublabel = typeof obj.sublabel === 'string' ? obj.sublabel.trim() : '';
    const rawParent =
      typeof obj.parentId === 'string' && obj.parentId.trim()
        ? obj.parentId.trim()
        : null;
    const relationType: OrgRelationType = obj.relationType === 'staff' ? 'staff' : 'line';
    const rawAccent = obj.accent as OrgAccentColor;
    const accent: OrgAccentColor = VALID_ACCENTS.has(rawAccent)
      ? rawAccent
      : i === 0
        ? 'emerald'
        : relationType === 'staff'
          ? 'slate'
          : i === 1
            ? 'teal'
            : (['blue', 'emerald', 'amber'] as OrgAccentColor[])[(i - 2) % 3];

    normalized.push({
      id,
      jabatan: jabatan || 'Unit / Jabatan',
      nama,
      ...(sublabel ? { sublabel } : {}),
      parentId: rawParent,
      relationType,
      accent,
    });
  }

  if (normalized.length === 0) {
    return DEFAULT_ORG_STRUCTURE.map((n) => ({ ...n }));
  }

  // Fallback inferensi hirarki otomatis untuk data lama berbentuk flat [{ nama, jabatan }]
  if (!hasExplicitHierarchy) {
    const firstId = normalized[0].id;
    const secondId = normalized.length > 1 ? normalized[1].id : firstId;
    for (let i = 0; i < normalized.length; i++) {
      if (i === 0) {
        normalized[i].parentId = null;
      } else if (i === 1) {
        normalized[i].parentId = firstId;
      } else {
        const lower = normalized[i].jabatan.toLowerCase();
        normalized[i].parentId = lower.includes('sekretaris') ? firstId : secondId;
      }
    }
  }

  // Pastikan parentId valid dan bebas siklus (anti-loop)
  const validIdSet = new Set(normalized.map((n) => n.id));
  for (const node of normalized) {
    if (!node.parentId || !validIdSet.has(node.parentId) || node.parentId === node.id) {
      node.parentId = null;
    }
  }

  const byId = new Map(normalized.map((n) => [n.id, n]));
  for (const node of normalized) {
    const visited = new Set<string>([node.id]);
    let currParentId = node.parentId;
    while (currParentId) {
      if (visited.has(currParentId)) {
        node.parentId = null;
        break;
      }
      visited.add(currParentId);
      currParentId = byId.get(currParentId)?.parentId ?? null;
    }
  }

  return normalized;
}

export function getDescendantIds(nodes: PejabatNode[], rootId: string): Set<string> {
  const childrenMap = new Map<string, string[]>();
  for (const n of nodes) {
    if (n.parentId) {
      const list = childrenMap.get(n.parentId) || [];
      list.push(n.id);
      childrenMap.set(n.parentId, list);
    }
  }
  const result = new Set<string>();
  const stack = [...(childrenMap.get(rootId) || [])];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (result.has(id)) continue;
    result.add(id);
    for (const childId of childrenMap.get(id) || []) {
      stack.push(childId);
    }
  }
  return result;
}

export interface FlattenedOrgItem {
  node: PejabatNode;
  depth: number;
}

export function flattenOrgTreeDfs(nodes: PejabatNode[]): FlattenedOrgItem[] {
  const validIds = new Set(nodes.map((n) => n.id));
  const childrenMap = new Map<string | null, PejabatNode[]>();
  for (const n of nodes) {
    const key = n.parentId && validIds.has(n.parentId) ? n.parentId : null;
    const arr = childrenMap.get(key) || [];
    arr.push(n);
    childrenMap.set(key, arr);
  }

  const out: FlattenedOrgItem[] = [];
  const visited = new Set<string>();

  const walk = (parentId: string | null, depth: number) => {
    for (const child of childrenMap.get(parentId) || []) {
      if (visited.has(child.id)) continue;
      visited.add(child.id);
      out.push({ node: child, depth });
      walk(child.id, depth + 1);
    }
  };

  walk(null, 0);
  // Safety catch for any detached items
  for (const n of nodes) {
    if (!visited.has(n.id)) {
      out.push({ node: n, depth: 0 });
    }
  }
  return out;
}

// -----------------------------------------------------------------------------
// SVG Tree Layout Calculator (100% Dinamis dari Hierarki Custom)
// -----------------------------------------------------------------------------

export interface OrgLayoutBox {
  node: PejabatNode;
  x: number;
  y: number;
  width: number;
  height: number;
  jabatanLines: string[];
  namaLines: string[];
  sublabelLines: string[];
  depth: number;
}

export interface OrgConnector {
  d: string;
  dashed: boolean;
}

export interface OrgChartLayout {
  width: number;
  height: number;
  headerHeight: number;
  boxes: OrgLayoutBox[];
  connectors: OrgConnector[];
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        lines.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += maxChars) {
        lines.push(word.slice(i, i + maxChars));
      }
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface CardMetrics {
  width: number;
  height: number;
  jabatanLines: string[];
  namaLines: string[];
  sublabelLines: string[];
}

function measureCard(node: PejabatNode, isSideStaff: boolean): CardMetrics {
  const width = isSideStaff ? 190 : 224;
  const jabatanLines = wrapText(node.jabatan, isSideStaff ? 22 : 26);
  const namaLines = wrapText(node.nama, isSideStaff ? 24 : 28);
  const sublabelLines = wrapText(node.sublabel || '', isSideStaff ? 26 : 30);

  const jabHeight = Math.max(1, jabatanLines.length) * 14;
  const namaBlockHeight = namaLines.length > 0 ? 10 + namaLines.length * 14 : 0;
  const subBlockHeight = sublabelLines.length > 0 ? 6 + sublabelLines.length * 12 : 0;
  const height = Math.max(60, 22 + jabHeight + namaBlockHeight + subBlockHeight);

  return { width, height, jabatanLines, namaLines, sublabelLines };
}

interface SubtreeBlock {
  width: number;
  height: number;
  anchorX: number; // Horizontal center of the root card relative to block left (x=0)
  boxes: OrgLayoutBox[];
  connectors: OrgConnector[];
}

function shiftBlock(block: SubtreeBlock, dx: number, dy: number): SubtreeBlock {
  return {
    width: block.width,
    height: block.height,
    anchorX: block.anchorX + dx,
    boxes: block.boxes.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy })),
    connectors: block.connectors,
    // Connectors are shifted cleanly via coordinate transform below when merging
  };
}

function translatePath(d: string, dx: number, dy: number): string {
  // Translates M x y / L x y / H x / V y commands generated by our orthogonal router
  return d.replace(/([MLHV])\s*(-?\d+(?:\.\d+)?)(?:\s+(-?\d+(?:\.\d+)?))?/g, (_, cmd, a, b) => {
    const na = Number(a);
    const nb = b !== undefined ? Number(b) : undefined;
    if (cmd === 'M' || cmd === 'L') {
      return `${cmd} ${Math.round((na + dx) * 10) / 10} ${Math.round(((nb || 0) + dy) * 10) / 10}`;
    }
    if (cmd === 'H') {
      return `H ${Math.round((na + dx) * 10) / 10}`;
    }
    if (cmd === 'V') {
      return `V ${Math.round((na + dy) * 10) / 10}`;
    }
    return _;
  });
}

function mergeBlockWithOffset(block: SubtreeBlock, dx: number, dy: number): SubtreeBlock {
  const shifted = shiftBlock(block, dx, dy);
  shifted.connectors = block.connectors.map((c) => ({
    ...c,
    d: translatePath(c.d, dx, dy),
  }));
  return shifted;
}

export function computeOrgChartLayout(
  rawNodes: PejabatNode[],
  showHeaderBar = true
): OrgChartLayout {
  const nodes = normalizeOrgNodes(rawNodes);
  const validIds = new Set(nodes.map((n) => n.id));
  const childrenMap = new Map<string | null, PejabatNode[]>();

  for (const n of nodes) {
    const pid = n.parentId && validIds.has(n.parentId) ? n.parentId : null;
    const arr = childrenMap.get(pid) || [];
    arr.push(n);
    childrenMap.set(pid, arr);
  }

  const H_GAP = 24;
  const V_GAP = 42;
  const STAFF_H_GAP = 36;
  const STAFF_STACK_GAP = 12;

  const buildSubtree = (node: PejabatNode, depth: number): SubtreeBlock => {
    const allChildren = childrenMap.get(node.id) || [];

    // Staff leaf nodes without their own children sit neatly to the right of the parent
    const sideStaffNodes = allChildren.filter(
      (c) => c.relationType === 'staff' && (childrenMap.get(c.id) || []).length === 0
    );
    const downChildren = allChildren.filter((c) => !sideStaffNodes.includes(c));

    const parentMetrics = measureCard(node, false);

    // Measure stacked side-staff cards
    const sideStaffMetrics = sideStaffNodes.map((s) => ({
      node: s,
      metrics: measureCard(s, true),
    }));
    const sideStaffMaxWidth =
      sideStaffMetrics.length > 0
        ? Math.max(...sideStaffMetrics.map((m) => m.metrics.width))
        : 0;
    const sideStaffTotalHeight =
      sideStaffMetrics.length > 0
        ? sideStaffMetrics.reduce((acc, m) => acc + m.metrics.height, 0) +
          Math.max(0, sideStaffMetrics.length - 1) * STAFF_STACK_GAP
        : 0;

    // Recursively build downward children subtrees
    const childBlocks = downChildren.map((c) => ({
      node: c,
      block: buildSubtree(c, depth + 1),
    }));

    const parentTopZoneHeight = Math.max(parentMetrics.height, sideStaffTotalHeight);
    const childrenTopY = parentTopZoneHeight + V_GAP;

    if (childBlocks.length === 0) {
      const totalWidth =
        parentMetrics.width +
        (sideStaffMaxWidth > 0 ? STAFF_H_GAP + sideStaffMaxWidth : 0);
      const anchorX = parentMetrics.width / 2;

      const boxes: OrgLayoutBox[] = [
        {
          node,
          x: 0,
          y: 0,
          ...parentMetrics,
          depth,
        },
      ];
      const connectors: OrgConnector[] = [];

      let staffY = 0;
      const staffX = parentMetrics.width + STAFF_H_GAP;
      const parentMidY = parentMetrics.height / 2;
      const stemX = parentMetrics.width + STAFF_H_GAP / 2;

      sideStaffMetrics.forEach((s, idx) => {
        boxes.push({
          node: s.node,
          x: staffX,
          y: staffY,
          ...s.metrics,
          depth: depth + 1,
        });
        const cardMidY = staffY + s.metrics.height / 2;
        if (idx === 0) {
          connectors.push({
            d: `M ${parentMetrics.width} ${parentMidY} L ${staffX} ${cardMidY}`,
            dashed: true,
          });
        } else {
          connectors.push({
            d: `M ${stemX} ${parentMidY} V ${cardMidY} H ${staffX}`,
            dashed: true,
          });
        }
        staffY += s.metrics.height + STAFF_STACK_GAP;
      });

      return {
        width: totalWidth,
        height: parentTopZoneHeight,
        anchorX,
        boxes,
        connectors,
      };
    }

    // Place children side by side starting from x = 0
    let cursorX = 0;
    const placedChildren: Array<{ node: PejabatNode; block: SubtreeBlock; leftX: number }> = [];
    for (let i = 0; i < childBlocks.length; i++) {
      const item = childBlocks[i];
      placedChildren.push({ ...item, leftX: cursorX });
      cursorX += item.block.width + (i < childBlocks.length - 1 ? H_GAP : 0);
    }

    const childrenSpanWidth = cursorX;
    const firstAnchorX = placedChildren[0].leftX + placedChildren[0].block.anchorX;
    const lastAnchorX =
      placedChildren[placedChildren.length - 1].leftX +
      placedChildren[placedChildren.length - 1].block.anchorX;
    const desiredAnchorX = (firstAnchorX + lastAnchorX) / 2;

    const parentHalfW = parentMetrics.width / 2;
    const parentRightWithStaff =
      parentHalfW + (sideStaffMaxWidth > 0 ? STAFF_H_GAP + sideStaffMaxWidth : 0);

    // Shift everything right if parent left overhang exceeds desiredAnchorX
    const globalShiftX = Math.max(0, parentHalfW - desiredAnchorX);
    const parentX = desiredAnchorX + globalShiftX - parentHalfW;
    const anchorX = parentX + parentHalfW;

    const totalWidth = Math.max(
      childrenSpanWidth + globalShiftX,
      anchorX + parentRightWithStaff
    );

    const boxes: OrgLayoutBox[] = [
      {
        node,
        x: parentX,
        y: 0,
        ...parentMetrics,
        depth,
      },
    ];
    const connectors: OrgConnector[] = [];

    // Side staff connectors
    const staffX = parentX + parentMetrics.width + STAFF_H_GAP;
    const parentMidY = parentMetrics.height / 2;
    const staffStemX = parentX + parentMetrics.width + STAFF_H_GAP / 2;
    let staffY = 0;
    sideStaffMetrics.forEach((s, idx) => {
      boxes.push({
        node: s.node,
        x: staffX,
        y: staffY,
        ...s.metrics,
        depth: depth + 1,
      });
      const cardMidY = staffY + s.metrics.height / 2;
      if (idx === 0) {
        connectors.push({
          d: `M ${parentX + parentMetrics.width} ${parentMidY} L ${staffX} ${cardMidY}`,
          dashed: true,
        });
      } else {
        connectors.push({
          d: `M ${staffStemX} ${parentMidY} V ${cardMidY} H ${staffX}`,
          dashed: true,
        });
      }
      staffY += s.metrics.height + STAFF_STACK_GAP;
    });

    // Orthogonal parent -> children connectors
    const busY = parentTopZoneHeight + V_GAP / 2;
    const shiftedFirstAnchor = firstAnchorX + globalShiftX;
    const shiftedLastAnchor = lastAnchorX + globalShiftX;

    // Parent bottom stem down to horizontal bus
    connectors.push({
      d: `M ${anchorX} ${parentMetrics.height} V ${busY}`,
      dashed: false,
    });

    // Horizontal bus bar across multiple children
    if (placedChildren.length > 1) {
      connectors.push({
        d: `M ${shiftedFirstAnchor} ${busY} H ${shiftedLastAnchor}`,
        dashed: false,
      });
    }

    let maxBottomY = childrenTopY;
    for (const pc of placedChildren) {
      const mergedChild = mergeBlockWithOffset(
        pc.block,
        pc.leftX + globalShiftX,
        childrenTopY
      );
      boxes.push(...mergedChild.boxes);
      connectors.push(...mergedChild.connectors);

      const childAnchor = pc.leftX + globalShiftX + pc.block.anchorX;
      connectors.push({
        d: `M ${childAnchor} ${busY} V ${childrenTopY}`,
        dashed: pc.node.relationType === 'staff',
      });

      maxBottomY = Math.max(maxBottomY, childrenTopY + pc.block.height);
    }

    return {
      width: totalWidth,
      height: maxBottomY,
      anchorX,
      boxes,
      connectors,
    };
  };

  const validIdCheck = new Set(nodes.map((n) => n.id));
  const roots = nodes.filter((n) => !n.parentId || !validIdCheck.has(n.parentId));
  const activeRoots = roots.length > 0 ? roots : [nodes[0]];

  const rootBlocks = activeRoots.map((r) => buildSubtree(r, 0));
  const ROOT_GAP = 36;
  const PADDING_X = 28;
  const HEADER_BOX_HEIGHT = showHeaderBar ? 74 : 0;
  const TOP_OFFSET = showHeaderBar ? 20 + HEADER_BOX_HEIGHT + 26 : 24;
  const BOTTOM_PADDING = 28;

  let cursorRootX = PADDING_X;
  const allBoxes: OrgLayoutBox[] = [];
  const allConnectors: OrgConnector[] = [];
  let maxTreeHeight = 0;

  for (let i = 0; i < rootBlocks.length; i++) {
    const merged = mergeBlockWithOffset(rootBlocks[i], cursorRootX, TOP_OFFSET);
    allBoxes.push(...merged.boxes);
    allConnectors.push(...merged.connectors);
    maxTreeHeight = Math.max(maxTreeHeight, merged.height);
    cursorRootX += merged.width + (i < rootBlocks.length - 1 ? ROOT_GAP : 0);
  }

  const totalWidth = Math.max(760, cursorRootX + PADDING_X);

  // Center tree horizontally inside minimum width 760 if narrower
  const contentWidth = cursorRootX - PADDING_X;
  const centerOffset = Math.max(0, (totalWidth - PADDING_X * 2 - contentWidth) / 2);
  if (centerOffset > 0) {
    for (const box of allBoxes) box.x += centerOffset;
    for (const conn of allConnectors) {
      conn.d = translatePath(conn.d, centerOffset, 0);
    }
  }

  const totalHeight = TOP_OFFSET + maxTreeHeight + BOTTOM_PADDING;

  return {
    width: Math.round(totalWidth),
    height: Math.round(totalHeight),
    headerHeight: HEADER_BOX_HEIGHT,
    boxes: allBoxes,
    connectors: allConnectors,
  };
}
