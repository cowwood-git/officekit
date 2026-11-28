interface ConceptEntry {
  conceptId: string;
  title: string;
  grade: number;
  gradeLabel: string;
  subject: string;
  unit: string;
  source: string;
  sourceUrl?: string;
  misconception?: string;
  topicId: string;
  week: number;
  day: number;
  related: { grade: number; gradeLabel: string; title: string; topicId: string }[];
}

const esc = (text: string): string => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

const card = (entry: ConceptEntry): string => {
  const source = entry.sourceUrl
    ? `<a href="${esc(entry.sourceUrl)}" rel="noopener" target="_blank">${esc(entry.source)}</a>`
    : esc(entry.source);
  return `<article class="concept-card">
    <div class="concept-meta"><span>${esc(entry.gradeLabel)}</span><span>${esc(entry.subject)}</span><span>${esc(entry.unit)}</span></div>
    <h2><a href="/kids/handwriting/?grade=${entry.grade}&topic=${encodeURIComponent(entry.topicId)}">${esc(entry.title)}</a></h2>
    <p class="concept-id"><code>${esc(entry.conceptId)}</code></p>
    ${
      entry.misconception
        ? `<p class="concept-mis"><b>흔한 오해와 바로잡기</b> ${esc(entry.misconception)}</p>`
        : ''
    }
    <p class="concept-source">출처: ${source}</p>
    ${
      entry.related.length
        ? `<p class="concept-related"><b>같은 제목</b> ${entry.related
            .map(
              (item) =>
                `<a href="/kids/handwriting/?grade=${item.grade}&topic=${encodeURIComponent(item.topicId)}">${esc(item.gradeLabel)}</a>`,
            )
            .join(' · ')}</p>`
        : ''
    }
  </article>`;
};

export async function start(): Promise<void> {
  const search = document.getElementById('concept-search') as HTMLInputElement | null;
  const grade = document.getElementById('concept-grade') as HTMLSelectElement | null;
  const subject = document.getElementById('concept-subject') as HTMLSelectElement | null;
  const results = document.getElementById('concept-results');
  const count = document.getElementById('concept-count');
  if (!search || !grade || !subject || !results || !count) return;

  results.innerHTML = '<p class="concept-empty">개념 목록을 불러오는 중…</p>';
  let entries: ConceptEntry[] = [];
  try {
    const response = await fetch('/kids/handwriting/concepts.json');
    if (!response.ok) throw new Error(String(response.status));
    entries = (await response.json()) as ConceptEntry[];
  } catch {
    results.innerHTML =
      '<p class="concept-empty">개념 목록을 불러오지 못했습니다. 잠시 뒤 새로 고쳐 주세요.</p>';
    return;
  }

  const params = new URLSearchParams(location.search);
  if (params.get('q')) search.value = params.get('q') ?? '';
  if (params.get('grade')) grade.value = params.get('grade') ?? '';
  if (params.get('subject')) subject.value = params.get('subject') ?? '';

  const render = (): void => {
    const q = search.value.trim().toLowerCase();
    const g = grade.value;
    const s = subject.value;
    const filtered = entries.filter((entry) => {
      if (g && String(entry.grade) !== g) return false;
      if (s && entry.subject !== s) return false;
      if (!q) return true;
      return [
        entry.title,
        entry.unit,
        entry.subject,
        entry.gradeLabel,
        entry.conceptId,
        entry.source,
        entry.misconception ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    count.textContent = `전체 ${entries.length.toLocaleString('ko-KR')}개 중 ${filtered.length.toLocaleString('ko-KR')}개`;
    if (filtered.length === 0) {
      results.innerHTML =
        '<p class="concept-empty">조건에 맞는 개념이 없습니다. 검색어를 줄이거나 학년·과목을 바꿔 보세요.</p>';
      return;
    }
    const shown = filtered.slice(0, 200);
    results.innerHTML = shown.map(card).join('');
    if (filtered.length > shown.length) {
      results.insertAdjacentHTML(
        'beforeend',
        `<p class="concept-empty">결과가 많아 ${shown.length}개만 보여 줍니다. 검색어를 더 넣어 주세요.</p>`,
      );
    }
  };

  search.addEventListener('input', render);
  grade.addEventListener('change', render);
  subject.addEventListener('change', render);
  render();
}
