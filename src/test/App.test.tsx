import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { SearchInput } from '../components/ui';
import { developmentSupportPosts } from '../mocks/developerKnowledge.mock';
import { getCategoryLabel, normalizeCategory } from '../services/developmentSupport';

describe('IWaz Synapse', () => {
  beforeEach(() => localStorage.clear());

  it('renders the final primary navigation and opens My Page directly', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/dashboard']}><App/></MemoryRouter>);
    const navigation = within(screen.getByRole('navigation', { name: '주 메뉴' }));
    const labels = ['대시보드', '인프라 관리', '사내 위키', 'AI 워크스페이스', '개발 지원'];
    labels.forEach((label) => {
      expect(navigation.getByRole('link', { name: label })).toBeInTheDocument();
    });
    expect(navigation.getAllByRole('link').map((link) => link.getAttribute('data-label'))).toEqual(labels);
    expect(navigation.queryByRole('link', { name: '마이페이지' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '마이페이지' }));
    expect(await screen.findByRole('heading', { name: '마이페이지' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: '마이페이지로 이동' })).not.toBeInTheDocument();
    expect(navigation.queryByText(/일정|회의록/)).not.toBeInTheDocument();
  });

  it('uses the final infrastructure tabs and nested server status views', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/infrastructure']}><App/></MemoryRouter>);
    const navigation = within(screen.getByRole('navigation', { name: '주 메뉴' }));
    expect(navigation.getByRole('link', { name: '인프라 관리' })).toHaveClass('active');
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['서버 현황', '서버 로그', '점검 일정']);
    expect(screen.getByRole('button', { name: '서버 개요' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('link', { name: /120/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('combobox', { name: '가동 상태 필터' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: '사용 상태 필터' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: '서버 정렬' })).toBeInTheDocument();
    expect(screen.queryByLabelText('서버 상태 기준')).not.toBeInTheDocument();
    expect(screen.queryByText('가동 상태')).not.toBeInTheDocument();
    expect(screen.queryByText('사용 상태')).not.toBeInTheDocument();
    expect(screen.getAllByText('현재 자원 사용률').length).toBeGreaterThan(0);
    expect(screen.queryByText(/자원 (여유|보통|주의|과부하)/)).not.toBeInTheDocument();
    expect(screen.queryByText('담당 / 위치')).not.toBeInTheDocument();
    expect(screen.queryByText(/사용 가능 여부/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '자원 현황' }));
    expect(screen.getByRole('combobox', { name: '자원 상태 필터' })).toBeInTheDocument();
    expect(screen.getByText('검색 결과 20대')).toBeInTheDocument();
    const resourceCard = screen.getByRole('link', { name: /217/ });
    expect(resourceCard).toHaveTextContent('데이터 처리 최적화 · 담당자 A');
    expect(resourceCard).not.toHaveTextContent('담당자 B');
    expect(screen.queryByText(/서버별 프로젝트|프로그램 실행 현황|인증서/)).not.toBeInTheDocument();
  });

  it('keeps server logs and integrates infrastructure alerts into maintenance', () => {
    const logs = render(<MemoryRouter initialEntries={['/infrastructure?view=logs']}><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: '최근 서버 로그' })).toBeInTheDocument();
    expect(screen.getAllByText('66 (A100 서버)').length).toBeGreaterThan(0);
    expect(screen.queryByText(/SAMPLE|가상|Mock/)).not.toBeInTheDocument();
    logs.unmount();
    render(<MemoryRouter initialEntries={['/infrastructure?view=maintenance']}><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: '예정된 점검' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '점검 및 인프라 알림' })).toBeInTheDocument();
    expect(screen.getAllByText(/AI 학습 서버 냉각 계통 점검/).length).toBeGreaterThan(0);
  });

  it('uses the initial top navigation without sidebar controls', () => {
    render(<MemoryRouter initialEntries={['/dashboard']}><App/></MemoryRouter>);
    const navigation = screen.getByRole('navigation', { name: '주 메뉴' });
    expect(navigation.closest('.app-header__nav-row')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /내비게이션 (접기|펼치기)/ })).not.toBeInTheDocument();
    expect(document.querySelector('.app-sidebar')).not.toBeInTheDocument();
  });

  it('filters activity statistics with the shared activity records', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/workspace?view=activity']}><App/></MemoryRouter>);
    expect(screen.getByText('날짜별 업무 시간 추이')).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: '프로젝트 필터' }), '서버 자원 현황');
    expect(screen.getByText(/전체 4건/)).toBeInTheDocument();
    expect(screen.getByText('프로그램별 업무 시간')).toBeInTheDocument();
  });

  it('creates automation requests from detected work and records the user decision', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/workspace?view=candidates']}><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: '자동화 요청' })).toBeInTheDocument();
    const request = screen.getByRole('heading', { name: '반복 빌드 결과 정리' }).closest('article');
    expect(request).toHaveTextContent('최근 업무일에 동일한 빌드 확인과 결과 기록이 4회 반복되었습니다.');
    await user.click(within(request!).getByRole('button', { name: /수락/ }));
    expect(screen.getByText(/반복 빌드 결과 정리 요청을 수락 처리했습니다/)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '자동화 이력' }));
    expect(screen.getByRole('heading', { name: '자동화 이력' })).toBeInTheDocument();
    expect(screen.getByText('수락')).toBeInTheDocument();
  });

  it('prefills the developer support form from a detected issue', () => {
    render(<MemoryRouter initialEntries={['/developer-support/errors/new?issue=ISSUE-DEPLOY-01']}><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: '코드 에러 등록' })).toBeInTheDocument();
    expect(screen.getByDisplayValue('배포 환경변수 적용 범위 오류')).toBeInTheDocument();
  });

  it('shows execution results on the applied request detail route', () => {
    render(<MemoryRouter initialEntries={['/workspace/requests/AR-002']}><App/></MemoryRouter>);
    expect(screen.getByText('자동화 실행 결과')).toBeInTheDocument();
    expect(screen.getByText(/주간업무결과_2026-08-04.xlsx/)).toBeInTheDocument();
  });

  it('renders server, wiki and developer details from their URL ids', async () => {
    const { unmount } = render(<MemoryRouter initialEntries={['/infrastructure/servers/asset-65']}><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: '65 (4090 서버)' })).toBeInTheDocument();
    unmount();
    const wiki = render(<MemoryRouter initialEntries={['/wiki/documents/WORK-OVERTIME-2026-2.0']}><App/></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: '연차·연장근무 그룹웨어 신청 방법' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '1. 주요 내용' })).toBeInTheDocument();
    expect(screen.getAllByText(/다우오피스 연차신청방법 안내/).length).toBeGreaterThan(0);
    expect(screen.getByText(/외부 승인 저장소에 보관/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /원문 열기/ })).not.toBeInTheDocument();
    wiki.unmount();
    render(<MemoryRouter initialEntries={['/developer-support/errors/1']}><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'React useEffect에서 API가 두 번 호출되는 문제' })).toBeInTheDocument();
  });

  it('uses one shared infrastructure refresh interval and cleans it up', () => {
    const intervalSpy = vi.spyOn(window, 'setInterval');
    const clearSpy = vi.spyOn(window, 'clearInterval');
    const view = render(<MemoryRouter initialEntries={['/dashboard']}><App/></MemoryRouter>);
    expect(intervalSpy).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(clearSpy).toHaveBeenCalledTimes(1);
    intervalSpy.mockRestore();
    clearSpy.mockRestore();
  });

  it('recovers from invalid persisted workspace data', () => {
    localStorage.setItem('iwaz-workspace-state', JSON.stringify({ version: 1, value: { invalid: true } }));
    render(<MemoryRouter initialEntries={['/workspace?view=candidates']}><App/></MemoryRouter>);
    expect(screen.getByText('반복 빌드 결과 정리')).toBeInTheDocument();
  });

  it('recovers when current-version storage still contains the previous request shape', () => {
    localStorage.setItem('iwaz-workspace-state', JSON.stringify({ version: 3, value: { requests: [{ id: 'AR-OLD', name: '이전 자동화 요청', status: '접수' }] } }));
    render(<MemoryRouter initialEntries={['/workspace']}><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'AI 워크스페이스' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '자동화 요청' })).toBeInTheDocument();
    expect(screen.getByText(/자동화 가능 업무를 확인/)).toBeInTheDocument();
  });

  it('uses concise wiki labels and keeps grounded answers', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/wiki?view=chat']}><App/></MemoryRouter>);
    expect(screen.getByRole('tab', { name: '위키' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '챗봇' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '챗봇' })).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: '질문 입력' }), '전사 자산 장비 현황 조사');
    await user.click(screen.getByRole('button', { name: '질문하기' }));
    expect((await screen.findAllByText(/2026년 전사 자산 및 장비 현황 조사/)).length).toBeGreaterThan(0);
  });

  it('restores the wiki explorer and department filter without expanding the confirmed tab structure', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/wiki']}><App/></MemoryRouter>);
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['위키', '챗봇']);
    expect(await screen.findByRole('heading', { name: '업무 지식을 한 번에 찾으세요.' })).toBeInTheDocument();
    expect(Array.from(document.querySelectorAll('.category-pills button')).map((button) => button.textContent)).toEqual(['전체', '전사 공지', '인사·복지', '규정·경영지원', 'IT·인프라', '업무 가이드', '신입사원 안내']);
    expect(screen.getByRole('heading', { name: '주요 위키' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '최신 개정' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '신입사원 안내' }));
    expect(screen.getByText(/검색 결과 3건/)).toBeInTheDocument();
    expect(screen.getAllByText('신입사원 안내').length).toBeGreaterThan(1);
    await user.click(screen.getByRole('button', { name: '전체' }));
    const departmentFilter = screen.getByRole('combobox', { name: '위키 부서 필터' });
    expect(departmentFilter).toHaveValue('전체 부서');
    await user.selectOptions(departmentFilter, '인사운영');
    expect(screen.getByText(/검색 결과 3건/)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: '위키 연도 필터' }), '2025');
    expect(screen.getByRole('combobox', { name: '위키 문서 범위' })).toHaveValue('all');
    expect(screen.getByText(/2025년 문서/)).toBeInTheDocument();
  });

  it('restores personal work and automation content without schedule cards', () => {
    render(<MemoryRouter initialEntries={['/my-page']}><App/></MemoryRouter>);
    expect(screen.getByRole('heading', { name: '오늘의 업무 요약' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '활동 구간 타임라인' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '업무 카테고리별 소요 시간' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '내 업무 자산과 요청' })).toBeInTheDocument();
    expect(screen.getByText('김가상 선임')).toBeInTheDocument();
    expect(screen.queryByText(/FRONTEND PROTOTYPE|프로토타입|Mock|sample|localStorage/)).not.toBeInTheDocument();
    expect(screen.queryByText(/캘린더|다가오는 일정|Google Calendar|일정 공유/)).not.toBeInTheDocument();
  });

  it('derives every developer support view from one unique post source', async () => {
    const user = userEvent.setup();
    expect(new Set(developmentSupportPosts.map((post) => post.id)).size).toBe(developmentSupportPosts.length);
    expect(new Set(developmentSupportPosts.map((post) => post.title)).size).toBe(developmentSupportPosts.length);
    expect(new Set(developmentSupportPosts.map((post) => post.message)).size).toBe(developmentSupportPosts.length);
    const ids = new Set(developmentSupportPosts.map((post) => post.id));
    developmentSupportPosts.forEach((post) => post.relatedPostIds.forEach((id) => {
      expect(id).not.toBe(post.id);
      expect(ids.has(id)).toBe(true);
    }));
    render(<MemoryRouter initialEntries={['/developer-support?view=errors']}><App/></MemoryRouter>);
    expect(screen.getByText('검색 결과 12건')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '해결 사례' }));
    expect(screen.getByText('검색 결과 7건')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '자주 발생하는 오류' }));
    expect(screen.getByText('검색 결과 11건')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: '내 등록 내역' }));
    expect(screen.getByText('검색 결과 3건')).toBeInTheDocument();
  });

  it('normalizes and applies developer support category query values', () => {
    expect(normalizeCategory('frontend')).toBe('FRONTEND');
    expect(normalizeCategory('DB')).toBe('DATABASE');
    expect(normalizeCategory('unknown-category')).toBe('ALL');
    developmentSupportPosts.forEach((post) => expect(getCategoryLabel(post.category)).not.toMatch(/^[A-Z_]+$/));
    const list = render(<MemoryRouter initialEntries={['/developer-support?view=errors&category=DATABASE']}><App/></MemoryRouter>);
    expect(screen.getByRole('combobox', { name: '카테고리 필터' })).toHaveValue('DATABASE');
    expect(screen.getByText('검색 결과 2건')).toBeInTheDocument();
    expect(screen.getByText('JPA 양방향 연관관계 응답에서 순환 참조가 발생하는 문제')).toBeInTheDocument();
    expect(screen.getByText('MariaDB connection pool이 반환되지 않아 고갈되는 문제')).toBeInTheDocument();
    list.unmount();
    const detail = render(<MemoryRouter initialEntries={['/developer-support/errors/6']}><App/></MemoryRouter>);
    expect(screen.getByText('개발 지원 · 데이터베이스')).toBeInTheDocument();
    detail.unmount();
    render(<MemoryRouter initialEntries={['/developer-support/errors/new']}><App/></MemoryRouter>);
    expect(screen.getByRole('combobox', { name: '카테고리' })).toHaveDisplayValue('프론트엔드');
  });

  it('opens the notification drawer', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/dashboard']}><App/></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: /알림 3개/ }));
    expect(screen.getByRole('dialog', { name: '알림 센터' })).toBeInTheDocument();
  });

  it('offers System, Light and Dark themes', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/dashboard']}><App/></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: /테마 선택/ }));
    expect(screen.getByRole('menuitemradio', { name: /Light 밝음/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: /Dark 어두움/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: /System 시스템 설정/ })).toBeInTheDocument();
  });

  it('updates and clears the shared search input', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<SearchInput value="" onChange={onChange} placeholder="검색"/>);
    await user.type(screen.getByPlaceholderText('검색'), '서버');
    expect(onChange).toHaveBeenCalled();
    rerender(<SearchInput value="서버" onChange={onChange} placeholder="검색"/>);
    await user.click(screen.getByRole('button', { name: '검색어 지우기' }));
    expect(onChange).toHaveBeenLastCalledWith('');
  });
});
