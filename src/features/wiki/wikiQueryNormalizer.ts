const stopWords = new Set([
  '관련', '기준', '규정', '안내', '알려줘', '알려주세요', '어떻게', '무엇', '뭐야', '되나요',
  '돼요', '해야', '하는', '하면', '있나요', '회사', '사내', '업무', '사용', '처리', '절차',
  '방법', '뭐', '처음', '정확히', '대한', '대해', '궁금해', '질문', '신청', '등록', '외부',
  '지원', '구매비', '그거', '그것', '그럼', '그러면'
]);

const particlePattern = /(으로는|이라면|하려면|에서는|에게는|까지는|부터는|인가요|합니다|해요|하고|해서|으면|면|으로|에서|에게|까지|부터|에는|이라|라는|은|는|이|가|을|를|에|의|도|로)$/u;

const normalizationRules: ReadonlyArray<[RegExp, string]> = [
  [/주\s*4\s*[.]\s*5\s*일제/g, '주4.5일제'],
  [/4\s*[.]\s*5\s*일제/g, '4.5일제'],
  [/주\s*4\s*일\s*반/g, '주4.5일제'],
  [/회사\s*카드|법카/g, '법인카드'],
  [/(?:새로|신규)\s*입사(?:하면|해서|한)?|신입\s*사원/g, '신규입사'],
  [/(회사|업무용)\s*노트북/g, '업무용 기기'],
  [/밖으로|외부로/g, '외부 반출'],
  [/가져가(?:도|려면|려고)?/g, '반출'],
  [/넘겨(?:야|주려|주려고)?/g, '인수인계'],
  [/기록\s*관리/g, '기록관리'],
  [/개인\s*정보/g, '개인정보'],
  [/브이에스\s*코드|vs\s*code/g, 'vscode'],
  [/아웃룩/g, 'outlook'],
  [/나스/g, 'nas']
];

export function normalizeWikiQueryText(value: string) {
  let normalized = value
    .normalize('NFKC')
    .toLocaleLowerCase('ko-KR')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[^0-9a-z가-힣.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [pattern, replacement] of normalizationRules) normalized = normalized.replace(pattern, replacement);
  return normalized.replace(/\s+/g, ' ').trim();
}

export function compactWikiQueryText(value: string) {
  return normalizeWikiQueryText(value).replace(/\s+/g, '');
}

export function tokenizeNormalizedWikiText(value: string) {
  return normalizeWikiQueryText(value)
    .split(/\s+/)
    .map((token) => token.replace(particlePattern, ''))
    .filter((token) => token.length >= 2 && !stopWords.has(token));
}

export function wikiCharacterBigrams(value: string) {
  const compact = compactWikiQueryText(value);
  const grams = new Set<string>();
  for (let index = 0; index < compact.length - 1; index += 1) grams.add(compact.slice(index, index + 2));
  return grams;
}
