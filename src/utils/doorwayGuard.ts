import type { DoorwayAlert, TopicFolder } from '@/types';
import { normalizePersianText } from '@/utils/format';

const IRAN_CITIES_AND_AREAS = new Set([
  'تهران',
  'مشهد',
  'اصفهان',
  'شیراز',
  'تبریز',
  'کرج',
  'اهواز',
  'قم',
  'رشت',
  'کرمان',
  'یزد',
  'ساری',
  'همدان',
  'اراک',
  'قزوین',
  'زنجان',
  'بندرعباس',
  'کیش',
  'ارومیه',
  'گرگان',
  'بوشهر',
  'سنندج',
  'کرمانشاه',
  'سمنان',
  'کاشان',
  'شمال',
  'جنوب',
  'شرق',
  'غرب',
]);

const STOP_WORDS = new Set([
  'در',
  'با',
  'از',
  'به',
  'برای',
  'و',
  'یا',
  'که',
  'های',
  'ها',
  'را',
  'یک',
  'بر',
  'تا',
  'این',
  'آن',
  'است',
]);

const MODEL_TOKEN_REGEX = /^(13\d{2}|14\d{2}|20\d{2}|v\d+|g\d+|[a-z]+\d+[a-z]*|\d+[a-z]+|pro|max|plus|ultra|mini|lite|slim|air|se)$/i;

export interface DoorwayCheckResult {
  isWarning: boolean;
  reason: 'near-duplicate' | 'city-or-model-doorway';
  similarityPct: number;
  matchedFolderId: string;
  matchedItemId: string;
  matchedTitle: string;
  detectedPattern?: string;
}

function tokenizeClean(raw: string): string[] {
  return normalizePersianText(raw)
    .replace(/[|—–\-.,،؛:!?؟«»"'()[\]/]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

function splitBaseAndModifiers(tokens: string[]): {
  baseTokens: string[];
  modifiers: string[];
} {
  const baseTokens: string[] = [];
  const modifiers: string[] = [];
  tokens.forEach((tok) => {
    if (IRAN_CITIES_AND_AREAS.has(tok) || MODEL_TOKEN_REGEX.test(tok)) {
      modifiers.push(tok);
    } else {
      baseTokens.push(tok);
    }
  });
  return { baseTokens, modifiers };
}

function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  setA.forEach((token) => {
    if (setB.has(token)) intersection += 1;
  });
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

export function compareTwoTitles(
  titleA: string,
  titleB: string
): {
  suspicious: boolean;
  reason: 'near-duplicate' | 'city-or-model-doorway';
  similarityPct: number;
  detectedPattern?: string;
} {
  const tokensA = tokenizeClean(titleA);
  const tokensB = tokenizeClean(titleB);
  if (tokensA.length < 2 || tokensB.length < 2) {
    return { suspicious: false, reason: 'near-duplicate', similarityPct: 0 };
  }

  const fullSim = jaccardSimilarity(tokensA, tokensB);
  const splitA = splitBaseAndModifiers(tokensA);
  const splitB = splitBaseAndModifiers(tokensB);
  const baseSim = jaccardSimilarity(splitA.baseTokens, splitB.baseTokens);

  const modsA = splitA.modifiers.join(' ');
  const modsB = splitB.modifiers.join(' ');
  const hasDifferentCityOrModel =
    (splitA.modifiers.length > 0 || splitB.modifiers.length > 0) && modsA !== modsB;

  if (hasDifferentCityOrModel && baseSim >= 0.68 && splitA.baseTokens.length >= 2) {
    const modDesc = [
      splitA.modifiers.length > 0 ? `«${splitA.modifiers.join('، ')}»` : '',
      splitB.modifiers.length > 0 ? `«${splitB.modifiers.join('، ')}»` : '',
    ]
      .filter(Boolean)
      .join(' در برابر ');
    return {
      suspicious: true,
      reason: 'city-or-model-doorway',
      similarityPct: Math.round(Math.max(baseSim, fullSim) * 100),
      detectedPattern: modDesc
        ? `تفاوت فقط در نام شهر/مدل (${modDesc})`
        : 'الگوی تغییر شهر یا مدل در انتهای عنوان',
    };
  }

  if (fullSim >= 0.62) {
    return {
      suspicious: true,
      reason: 'near-duplicate',
      similarityPct: Math.round(fullSim * 100),
      detectedPattern: 'هم‌پوشانی بالای کلیدواژه و نیت جست‌وجو با صفحهٔ موجود',
    };
  }

  return {
    suspicious: false,
    reason: 'near-duplicate',
    similarityPct: Math.round(fullSim * 100),
  };
}

export function checkTitleAgainstExisting(
  candidateTitle: string,
  folders: TopicFolder[],
  excludeItemId?: string
): DoorwayCheckResult | null {
  if (!candidateTitle.trim() || candidateTitle.trim().length < 6) return null;

  let best: DoorwayCheckResult | null = null;

  for (const folder of folders) {
    for (const item of folder.items) {
      if (excludeItemId && item.id === excludeItemId) continue;
      const cmp = compareTwoTitles(candidateTitle, item.title);
      if (cmp.suspicious && (!best || cmp.similarityPct > best.similarityPct)) {
        best = {
          isWarning: true,
          reason: cmp.reason,
          similarityPct: cmp.similarityPct,
          matchedFolderId: folder.id,
          matchedItemId: item.id,
          matchedTitle: item.title,
          detectedPattern: cmp.detectedPattern,
        };
      }
    }
  }

  return best;
}

export function scanFoldersForDoorwayAlerts(folders: TopicFolder[]): DoorwayAlert[] {
  const flatItems = folders.flatMap((folder) =>
    folder.items.map((item) => ({ folderId: folder.id, item }))
  );

  const alerts: DoorwayAlert[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < flatItems.length; i += 1) {
    const first = flatItems[i];
    for (let j = i + 1; j < flatItems.length; j += 1) {
      const second = flatItems[j];
      if (first.item.doorwayResolvedAngle || second.item.doorwayResolvedAngle) continue;

      const pairKey = [first.item.id, second.item.id].sort().join('::');
      if (seenPairs.has(pairKey)) continue;

      const cmp = compareTwoTitles(first.item.title, second.item.title);
      if (cmp.suspicious) {
        seenPairs.add(pairKey);
        alerts.push({
          id: `dw-${pairKey}`,
          sourceFolderId: second.folderId,
          sourceItemId: second.item.id,
          sourceTitle: second.item.title,
          matchedFolderId: first.folderId,
          matchedItemId: first.item.id,
          matchedTitle: first.item.title,
          reason: cmp.reason,
          similarityPct: cmp.similarityPct,
          detectedPattern: cmp.detectedPattern,
          status: 'open',
        });
      }
    }
  }

  return alerts;
}

const DISTINCT_ANGLES = [
  '— بررسی تخصصی معیارهای انتخاب و تجربه کاربری',
  '— مقایسهٔ فنی مزایا، معایب و خطاهای رایج خریداران',
  '— راهنمای عیب‌یابی، نگهداری و کاهش هزینه‌ها',
  '— چک‌لیست تصمیم‌گیری سریع بر اساس بودجه و نیاز واقعی',
];

export function suggestReangledTitle(title: string, index = 0): string {
  const clean = title.replace(/\s*—\s*.*$/, '').trim();
  const angle = DISTINCT_ANGLES[index % DISTINCT_ANGLES.length];
  return `${clean} ${angle}`;
}
