// CFP requirements, from the Figma A10 (Associate Professor, Master's route).
// shortcut: one list for every rank, split it per rank when the other routes are designed.
// files: how many uploads the item needs. uses: the item reuses files attached above instead.
export const CFP_GROUPS = [
  {
    title: 'Requirements',
    sub: 'All four are required',
    items: [
      { key: 'permanent', title: 'I. Permanent status', sub: 'Copy of your current permanent appointment', fields: [['Position', 'Assistant Professor IV'], ['Status of appointment', 'Permanent']], files: 1 },
      { key: 'service', title: 'II. Two years of service', sub: 'At least 2 years of service at MSU', fields: [['Start of service', 'Aug 15, 2019'], ['Length of service', '7 years, 3 months']], files: 1, fileLabel: 'service record' },
      { key: 'units', title: 'III. At least 3 units', sub: 'Teaching load of at least 3 units this semester', fields: [['Semester', '1st sem 2026–2027'], ['Units', '23.0']], files: 1 },
      { key: 'ter', title: 'IV. Route 3: TER', sub: 'Average TER of at least Very Satisfactory for the last four semesters', fields: [['Average TER', '93.84'], ['Rating', 'Very Good']], files: 1 },
    ],
  },
  {
    title: 'Outputs',
    sub: "Required for the Master's route to Associate Professor",
    items: [
      { key: 'publication', title: '1. Publication', sub: 'Authorship of one scholarly article in a professional or technical journal (Form 2)', fields: [['Title', ''], ['Journal and year', ''], ['Authors (your name in bold)', ''], ['Date published', ''], ['DOI', ''], ['Proof of indexing (Scopus link)', '']], files: 1, fileLabel: 'copy of the paper' },
      { key: 'research', title: '2. Two researches', sub: 'Two completed research reports', fields: [['Research 1', ''], ['Research 2', '']], files: 2, fileLabel: 'report' },
    ],
  },
  {
    title: 'Entry requirements',
    sub: "Part I, Rank Categorization (ISRP) · Associate Professor, Master's route (item 3) · The TER requirement is answered once, in IV. Route 3: TER above. Documents you already attached are reused.",
    items: [
      { key: 'degree', title: "3. A Master's degree in one's field of specialization", sub: 'Degree, institution and date graduated', fields: [['Degree title', ''], ['Institution', ''], ['Date graduated', ''], ['Thesis title', '']], files: 1, fileLabel: 'diploma, transcript and thesis' },
      { key: 'teachingExp', title: 'At least three (3) years teaching experience in MSUS or other reputable universities', sub: 'Counted from your service record', fields: [['Teaching experience', ''], ['Where', '']], uses: 'Uses: Service record from II' },
      { key: 'rankTime', title: 'At least two (2) years served as Assistant Professor in MSUS', sub: 'With permanent position', fields: [['Present rank', ''], ['Time in rank', '']], uses: 'Uses: Service record from II and Appointment copy from I' },
    ],
  },
];

export const CFP_ITEMS = CFP_GROUPS.flatMap((g) => g.items);

// Missing parts of one item, as short phrases. Empty means complete.
export function cfpMissing(item, entry = {}) {
  const miss = item.fields.filter(([label]) => !String(entry[label] || '').trim()).map(([label]) => label);
  for (let i = 0; i < (item.files || 0); i += 1) if (!entry.files?.[i]) miss.push(item.files > 1 ? `${item.fileLabel || 'file'} ${i + 1}` : item.fileLabel || 'file');
  return miss;
}