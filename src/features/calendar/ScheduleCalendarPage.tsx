import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  ListFilter,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserRound,
  UsersRound,
  WandSparkles,
  X
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DemoStateControl,
  Drawer,
  Modal,
  PageHeader,
  PageState,
  SectionCard,
  StatusBadge,
  Tabs,
  Toast
} from '../../components/ui';
import { sampleUser } from '../../mocks/users.mock';
import type { DemoState, Severity } from '../../types';
import type { ScheduleCandidate } from '../../types/workSummary';
import { calendarDepartments } from './calendar.mock';
import {
  addMonths,
  formatDateKey,
  formatEventDateTime,
  formatMonthTitle,
  getGridRange,
  getMonthGrid,
  isAiSource,
  occursOnDate,
  parseDateKey,
  toEventDateKey,
  toSeoulDateTime
} from './dateUtils';
import { calendarService } from './services/calendarService';
import type {
  CalendarEvent,
  CalendarEventFormValue,
  CalendarEventSource,
  CalendarEventStatus,
  CalendarEventType,
  CalendarFilters,
  CalendarVisibility,
  CreateCalendarEventInput
} from './types';
import './calendar.css';

const CURRENT_USER = {
  id: 'EMP-SAMPLE-001',
  name: sampleUser.name,
  departmentId: 'DEPT-DEV',
  departmentName: sampleUser.department
};

const eventTypeLabels: Record<CalendarEventType, string> = {
  MEETING: '회의',
  PROJECT: '프로젝트',
  DEADLINE: '마감',
  ADMIN: '행정',
  INFRASTRUCTURE: '인프라',
  LEAVE: '휴가',
  AUTOMATION: '자동화',
  ETC: '기타'
};

const sourceLabels: Record<CalendarEventSource, string> = {
  MANUAL: '직접 등록',
  DAILY_WORK_SUMMARY: '일일 업무 요약',
  MEETING_MINUTES: '회의록 분석',
  INFRASTRUCTURE_LOG: '인프라 로그',
  SYSTEM: '시스템'
};

const candidateSourceToEventSource = (source: ScheduleCandidate['source']): CalendarEventSource =>
  source === 'MANUAL_INPUT' ? 'MANUAL' : source;

const statusLabels: Record<CalendarEventStatus, string> = {
  DRAFT: '초안',
  PENDING_REVIEW: '검토 대기',
  CONFIRMED: '확정',
  CANCELLED: '취소'
};

const visibilityLabels: Record<CalendarVisibility, string> = {
  PRIVATE: '나만 보기',
  DEPARTMENT: '부서 공개',
  COMPANY: '전사 공개'
};

const statusTone = (status: CalendarEventStatus): Severity =>
  status === 'CONFIRMED' ? 'normal' : status === 'CANCELLED' ? 'danger' : 'warning';

const emptyFilters: CalendarFilters = {
  query: '',
  departmentId: 'ALL',
  eventType: 'ALL',
  visibility: 'ALL',
  status: 'ALL',
  source: 'ALL',
  mineOnly: false,
  aiOnly: false
};

const defaultFormValue = (date = formatDateKey(new Date())): CalendarEventFormValue => ({
  title: '',
  description: '',
  startDate: date,
  endDate: date,
  startTime: '09:00',
  endTime: '10:00',
  allDay: false,
  eventType: 'MEETING',
  visibility: 'DEPARTMENT',
  departmentId: CURRENT_USER.departmentId,
  departmentName: CURRENT_USER.departmentName,
  participantNames: '',
  location: ''
});

const eventToForm = (event: CalendarEvent): CalendarEventFormValue => ({
  title: event.title,
  description: event.description ?? '',
  startDate: toEventDateKey(event.startAt),
  endDate: toEventDateKey(event.endAt),
  startTime: event.allDay ? '09:00' : event.startAt.slice(11, 16),
  endTime: event.allDay ? '10:00' : event.endAt.slice(11, 16),
  allDay: event.allDay,
  eventType: event.eventType,
  visibility: event.visibility,
  departmentId: event.departmentId ?? '',
  departmentName: event.departmentName ?? '',
  participantNames: event.participantNames?.join(', ') ?? '',
  location: event.location ?? ''
});

const candidateToForm = (candidate: ScheduleCandidate): CalendarEventFormValue => {
  const department = calendarDepartments.find((item) => item.name === candidate.departmentName);
  return {
    ...defaultFormValue(candidate.startsAt.slice(0, 10)),
    title: candidate.title,
    description: candidate.description,
    startDate: candidate.startsAt.slice(0, 10),
    endDate: candidate.endsAt.slice(0, 10),
    startTime: candidate.startsAt.slice(11, 16),
    endTime: candidate.endsAt.slice(11, 16),
    departmentId: department?.id ?? CURRENT_USER.departmentId,
    departmentName: candidate.departmentName,
    participantNames: candidate.attendees.join(', ')
  };
};

const formToInput = (
  value: CalendarEventFormValue,
  source: CalendarEventSource,
  status: CalendarEventStatus = 'CONFIRMED'
): CreateCalendarEventInput => {
  const participants = [...new Set(value.participantNames.split(',').map((item) => item.trim()).filter(Boolean))];
  return {
    title: value.title.trim(),
    description: value.description.trim(),
    startAt: value.allDay ? value.startDate : toSeoulDateTime(value.startDate, value.startTime),
    endAt: value.allDay ? value.endDate : toSeoulDateTime(value.endDate, value.endTime),
    allDay: value.allDay,
    eventType: value.eventType,
    source,
    status,
    visibility: value.visibility,
    departmentId: value.departmentId || undefined,
    departmentName: value.departmentName || undefined,
    organizerId: CURRENT_USER.id,
    organizerName: CURRENT_USER.name,
    participantNames: participants,
    location: value.location.trim() || undefined
  };
};

interface FormContext {
  mode: 'create' | 'edit' | 'candidate';
  initial: CalendarEventFormValue;
  event?: CalendarEvent;
  candidate?: ScheduleCandidate;
}

function EventFormModal({
  context,
  duplicates,
  onClose,
  onSubmit,
  onForceSave,
  onOpenDuplicate
}: {
  context: FormContext | null;
  duplicates: CalendarEvent[];
  onClose: () => void;
  onSubmit: (value: CalendarEventFormValue) => void;
  onForceSave: () => void;
  onOpenDuplicate: (event: CalendarEvent) => void;
}) {
  const [value, setValue] = useState<CalendarEventFormValue>(defaultFormValue());
  const [error, setError] = useState('');

  useEffect(() => {
    if (context) {
      setValue(context.initial);
      setError('');
    }
  }, [context]);

  const update = <K extends keyof CalendarEventFormValue>(key: K, next: CalendarEventFormValue[K]) =>
    setValue((current) => ({ ...current, [key]: next }));

  const submit = () => {
    if (!value.title.trim()) return setError('일정 제목을 입력해 주세요.');
    if (value.title.trim().length > 80) return setError('일정 제목은 80자 이하로 입력해 주세요.');
    if (!value.startDate || !value.endDate) return setError('시작일과 종료일을 입력해 주세요.');
    const start = value.allDay ? value.startDate : `${value.startDate}T${value.startTime}`;
    const end = value.allDay ? value.endDate : `${value.endDate}T${value.endTime}`;
    if (end < start) return setError('종료 일시는 시작 일시보다 빠를 수 없습니다.');
    if (value.visibility === 'DEPARTMENT' && !value.departmentId) return setError('부서 공개 일정은 부서를 선택해야 합니다.');
    setError('');
    onSubmit(value);
  };

  return (
    <Modal
      title={context?.mode === 'edit' ? '일정 수정' : context?.mode === 'candidate' ? '일정 후보 검토·승인' : '새 일정 등록'}
      open={!!context}
      onClose={onClose}
      footer={
        <div className="button-row">
          <button className="button button--secondary" onClick={onClose}>취소</button>
          <button className="button button--primary" onClick={submit}>
            {context?.mode === 'candidate' ? <><Check /> 승인·등록</> : context?.mode === 'edit' ? '수정 저장' : '일정 등록'}
          </button>
        </div>
      }
    >
      {context && (
        <>
          {context.mode === 'candidate' && (
            <div className="calendar-source-note">
              <Sparkles /><span><strong>{sourceLabels[candidateSourceToEventSource(context.candidate?.source ?? 'DAILY_WORK_SUMMARY')]}에서 추출</strong>{context.candidate?.evidenceSummary}</span>
            </div>
          )}
          <div className="form-grid calendar-form">
            <label className="field field--wide"><span>일정 제목 *</span><input value={value.title} maxLength={80} onChange={(event) => update('title', event.target.value)} /></label>
            <label className="field"><span>시작 날짜 *</span><input type="date" value={value.startDate} onChange={(event) => update('startDate', event.target.value)} /></label>
            <label className="field"><span>종료 날짜 *</span><input type="date" value={value.endDate} onChange={(event) => update('endDate', event.target.value)} /></label>
            <label className="calendar-check field--wide"><input type="checkbox" checked={value.allDay} onChange={(event) => update('allDay', event.target.checked)} /> 하루 종일</label>
            <label className="field"><span>시작 시간</span><input type="time" value={value.startTime} disabled={value.allDay} onChange={(event) => update('startTime', event.target.value)} /></label>
            <label className="field"><span>종료 시간</span><input type="time" value={value.endTime} disabled={value.allDay} onChange={(event) => update('endTime', event.target.value)} /></label>
            <label className="field"><span>일정 유형 *</span><select value={value.eventType} onChange={(event) => update('eventType', event.target.value as CalendarEventType)}>{Object.entries(eventTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label className="field"><span>공개 범위 *</span><select value={value.visibility} onChange={(event) => update('visibility', event.target.value as CalendarVisibility)}>{Object.entries(visibilityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label className="field"><span>부서</span><select value={value.departmentId} disabled={value.visibility !== 'DEPARTMENT'} onChange={(event) => {
              const department = calendarDepartments.find((item) => item.id === event.target.value);
              setValue((current) => ({ ...current, departmentId: event.target.value, departmentName: department?.name ?? '' }));
            }}><option value="">부서 선택</option>{calendarDepartments.filter((item) => item.id !== 'ALL').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="field"><span>장소</span><input value={value.location} onChange={(event) => update('location', event.target.value)} placeholder="예: 가상 회의실 A" /></label>
            <label className="field field--wide"><span>참석자</span><input value={value.participantNames} onChange={(event) => update('participantNames', event.target.value)} placeholder="쉼표로 구분해 주세요." /></label>
            <label className="field field--wide"><span>설명</span><textarea rows={4} value={value.description} onChange={(event) => update('description', event.target.value)} /></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {duplicates.length > 0 && (
            <div className="duplicate-warning" role="alert">
              <AlertTriangle />
              <div>
                <strong>중복 가능성이 있는 일정 {duplicates.length}건을 찾았습니다.</strong>
                <p>시간과 부서·참석자가 겹칩니다. 서버 연동 후에도 다시 검증해야 합니다.</p>
                <div className="duplicate-list">{duplicates.map((item) => <button key={item.id} onClick={() => onOpenDuplicate(item)}>{formatEventDateTime(item)} · {item.title}</button>)}</div>
                <div className="button-row"><button className="button button--secondary" onClick={onClose}>등록 취소</button><button className="button button--danger" onClick={onForceSave}>그래도 등록</button></div>
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

function EventDetail({
  event,
  onClose,
  onEdit,
  onCancel,
  onDelete
}: {
  event: CalendarEvent | null;
  onClose: () => void;
  onEdit: (event: CalendarEvent) => void;
  onCancel: (event: CalendarEvent) => void;
  onDelete: (event: CalendarEvent) => void;
}) {
  return (
    <Drawer title="일정 상세" open={!!event} onClose={onClose} wide>
      {event && (
        <article className="calendar-detail">
          <div className="drawer-badges">
            <StatusBadge tone={statusTone(event.status)}>{statusLabels[event.status]}</StatusBadge>
            <span className={`event-type-badge event-type-badge--${event.eventType.toLowerCase()}`}>{eventTypeLabels[event.eventType]}</span>
            {isAiSource(event) && <StatusBadge tone="info">{sourceLabels[event.source]}에서 추출</StatusBadge>}
          </div>
          <h2>{event.title}</h2>
          <p>{event.description || '등록된 설명이 없습니다.'}</p>
          <dl className="calendar-detail-grid">
            <div><dt><Clock3 /> 일시</dt><dd>{formatEventDateTime(event)}</dd></div>
            <div><dt><UsersRound /> 공개 범위</dt><dd>{visibilityLabels[event.visibility]}</dd></div>
            <div><dt><UserRound /> 주최자</dt><dd>{event.organizerName || '-'}</dd></div>
            <div><dt><UsersRound /> 참석자</dt><dd>{event.participantNames?.join(', ') || '-'}</dd></div>
            <div><dt><MapPin /> 장소</dt><dd>{event.location || '-'}</dd></div>
            <div><dt><CalendarDays /> 부서</dt><dd>{event.departmentName || '-'}</dd></div>
          </dl>
          <SectionCard title="생성 정보">
            <dl className="detail-grid">
              <div><dt>생성 출처</dt><dd>{sourceLabels[event.source]}</dd></div>
              <div><dt>후보 ID</dt><dd>{event.sourceCandidateId || '-'}</dd></div>
              <div><dt>관련 요약</dt><dd>{event.sourceSummaryId || '-'}</dd></div>
              <div><dt>생성일</dt><dd>{event.createdAt.slice(0, 16).replace('T', ' ')}</dd></div>
              <div><dt>수정일</dt><dd>{event.updatedAt.slice(0, 16).replace('T', ' ')}</dd></div>
            </dl>
          </SectionCard>
          <div className="calendar-detail-actions">
            <button className="button button--secondary" onClick={() => onEdit(event)}><Pencil /> 수정</button>
            {event.status !== 'CANCELLED' && <button className="button button--danger" onClick={() => onCancel(event)}><X /> 일정 취소</button>}
            <button className="button button--danger" onClick={() => onDelete(event)}><Trash2 /> 완전 삭제</button>
          </div>
          <p className="calendar-delete-note">일정 취소는 이력을 유지하고, 완전 삭제는 브라우저 Mock 저장소에서 제거합니다.</p>
        </article>
      )}
    </Drawer>
  );
}

export function ScheduleCalendarPage() {
  const tabs = ['통합 캘린더', '부서별 일정', '일정 후보', '회의록 분석', '승인 대기', '등록 이력'];
  const [tab, setTab] = useState('통합 캘린더');
  const [state, setState] = useState<DemoState>('normal');
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [candidates, setCandidates] = useState<ScheduleCandidate[]>([]);
  const [filters, setFilters] = useState<CalendarFilters>(emptyFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [formContext, setFormContext] = useState<FormContext | null>(null);
  const [duplicates, setDuplicates] = useState<CalendarEvent[]>([]);
  const [pendingInput, setPendingInput] = useState<CreateCalendarEventInput | null>(null);
  const [toast, setToast] = useState('');
  const days = useMemo(() => getMonthGrid(month), [month]);
  const range = useMemo(() => getGridRange(month), [month]);

  const load = useCallback(async () => {
    const [nextEvents, nextCandidates] = await Promise.all([
      calendarService.getEvents(range),
      calendarService.getCandidates()
    ]);
    setEvents(nextEvents);
    setCandidates(nextCandidates);
  }, [range.end, range.start]);

  useEffect(() => { void load(); }, [load]);

  const filteredEvents = useMemo(() => events.filter((event) => {
    const searchable = `${event.title} ${event.description ?? ''} ${event.location ?? ''} ${event.participantNames?.join(' ') ?? ''} ${event.departmentName ?? ''}`.toLocaleLowerCase('ko-KR');
    const queryMatches = searchable.includes(filters.query.trim().toLocaleLowerCase('ko-KR'));
    const departmentMatches = filters.departmentId === 'ALL'
      || event.visibility === 'COMPANY'
      || (event.visibility === 'PRIVATE' && event.organizerId === CURRENT_USER.id)
      || (event.visibility === 'DEPARTMENT' && event.departmentId === filters.departmentId);
    return queryMatches
      && departmentMatches
      && (filters.eventType === 'ALL' || event.eventType === filters.eventType)
      && (filters.visibility === 'ALL' || event.visibility === filters.visibility)
      && (filters.status === 'ALL' || event.status === filters.status)
      && (filters.source === 'ALL' || event.source === filters.source)
      && (!filters.mineOnly || event.organizerId === CURRENT_USER.id || event.participantIds?.includes(CURRENT_USER.id))
      && (!filters.aiOnly || isAiSource(event));
  }), [events, filters]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: keyof CalendarFilters; label: string }> = [];
    if (filters.departmentId !== 'ALL') chips.push({ key: 'departmentId', label: calendarDepartments.find((item) => item.id === filters.departmentId)?.name ?? filters.departmentId });
    if (filters.eventType !== 'ALL') chips.push({ key: 'eventType', label: eventTypeLabels[filters.eventType] });
    if (filters.visibility !== 'ALL') chips.push({ key: 'visibility', label: visibilityLabels[filters.visibility] });
    if (filters.status !== 'ALL') chips.push({ key: 'status', label: statusLabels[filters.status] });
    if (filters.source !== 'ALL') chips.push({ key: 'source', label: sourceLabels[filters.source] });
    if (filters.mineOnly) chips.push({ key: 'mineOnly', label: '내 일정' });
    if (filters.aiOnly) chips.push({ key: 'aiOnly', label: 'AI 추출' });
    return chips;
  }, [filters]);

  const openCreate = (date = formatDateKey(new Date())) => {
    setDuplicates([]);
    setPendingInput(null);
    setFormContext({ mode: 'create', initial: defaultFormValue(date) });
  };

  const closeForm = () => {
    setFormContext(null);
    setDuplicates([]);
    setPendingInput(null);
  };

  const persistInput = async (input: CreateCalendarEventInput, duplicateAccepted = false) => {
    if (!formContext) return;
    if (formContext.mode === 'edit' && formContext.event) {
      await calendarService.updateEvent(formContext.event.id, input, duplicateAccepted);
      setToast('일정을 수정했습니다.');
    } else if (formContext.mode === 'candidate' && formContext.candidate) {
      await calendarService.approveCandidate(formContext.candidate, input, duplicateAccepted);
      setToast('일정 후보를 승인하고 캘린더에 등록했습니다.');
      setTab('통합 캘린더');
    } else {
      await calendarService.createEvent(input, duplicateAccepted);
      setToast('새 일정을 등록했습니다.');
    }
    closeForm();
    await load();
  };

  const submitForm = async (value: CalendarEventFormValue) => {
    if (!formContext) return;
    const source = formContext.mode === 'candidate'
      ? candidateSourceToEventSource(formContext.candidate?.source ?? 'DAILY_WORK_SUMMARY')
      : formContext.event?.source ?? 'MANUAL';
    const input = formToInput(value, source);
    const found = await calendarService.findDuplicates(input, formContext.event?.id);
    setPendingInput(input);
    if (found.length) {
      setDuplicates(found);
      return;
    }
    await persistInput(input);
  };

  const forceSave = async () => {
    if (pendingInput) await persistInput(pendingInput, true);
  };

  const cancelEvent = async (event: CalendarEvent) => {
    await calendarService.cancelEvent(event.id);
    setSelectedEvent(null);
    setToast('일정을 취소 상태로 변경했습니다.');
    await load();
  };

  const deleteEvent = async (event: CalendarEvent) => {
    await calendarService.deleteEvent(event.id, event.title);
    setSelectedEvent(null);
    setToast('Mock 저장소에서 일정을 완전히 삭제했습니다.');
    await load();
  };

  const rejectCandidate = async (candidate: ScheduleCandidate) => {
    await calendarService.rejectCandidate(candidate.id);
    setToast('일정 후보를 거절했습니다.');
    await load();
  };

  const removeFilter = (key: keyof CalendarFilters) => {
    const initial = emptyFilters[key];
    setFilters((current) => ({ ...current, [key]: initial }));
  };

  const todayKey = formatDateKey(new Date());
  const showCalendar = tab === '통합 캘린더' || tab === '부서별 일정';
  const visibleCandidates = candidates.filter((candidate) =>
    tab === '승인 대기'
      ? candidate.reviewStatus === 'DETECTED' || candidate.reviewStatus === 'REVIEWING'
      : tab === '일정 후보'
  );

  return (
    <>
      <PageHeader title="일정·회의록" description="월간 일정을 관리하고 AI가 감지한 일정 후보를 검토한 후 등록합니다." action={<DemoStateControl value={state} onChange={setState} />} />
      <Tabs items={tabs} value={tab} onChange={(next) => {
        setTab(next);
        if (next === '부서별 일정') setFilterOpen(true);
      }} />
      <PageState state={state} emptyTitle="현재 조건에 표시할 일정이 없습니다.">
        {showCalendar && (
          <div className="calendar-workspace">
            <SectionCard className="calendar-shell">
              <div className="calendar-toolbar">
                <div className="calendar-navigation">
                  <button className="icon-button calendar-arrow" onClick={() => setMonth((current) => addMonths(current, -1))} aria-label="이전 달"><ChevronLeft /></button>
                  <button className="button button--secondary calendar-today" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>오늘</button>
                  <button className="icon-button calendar-arrow" onClick={() => setMonth((current) => addMonths(current, 1))} aria-label="다음 달"><ChevronRight /></button>
                </div>
                <h2 aria-live="polite">{formatMonthTitle(month)}</h2>
                <div className="calendar-toolbar-actions">
                  <label className="calendar-search"><Search /><span className="sr-only">현재 월 일정 검색</span><input value={filters.query} onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))} placeholder="현재 월 일정 검색" />{filters.query && <button onClick={() => setFilters((current) => ({ ...current, query: '' }))} aria-label="일정 검색어 지우기"><X /></button>}</label>
                  <button className={`button button--secondary ${filterOpen ? 'is-active' : ''}`} onClick={() => setFilterOpen((value) => !value)} aria-expanded={filterOpen}><Filter /> 필터</button>
                  <button className="button button--primary" onClick={() => openCreate()}><Plus /> 일정 등록</button>
                </div>
              </div>
              {filterOpen && (
                <div className="calendar-filter-panel">
                  <label><span>부서</span><select value={filters.departmentId} onChange={(event) => setFilters((current) => ({ ...current, departmentId: event.target.value }))}>{calendarDepartments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                  <label><span>일정 유형</span><select value={filters.eventType} onChange={(event) => setFilters((current) => ({ ...current, eventType: event.target.value as CalendarFilters['eventType'] }))}><option value="ALL">전체 유형</option>{Object.entries(eventTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
                  <label><span>공개 범위</span><select value={filters.visibility} onChange={(event) => setFilters((current) => ({ ...current, visibility: event.target.value as CalendarFilters['visibility'] }))}><option value="ALL">전체 공개 범위</option>{Object.entries(visibilityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
                  <label><span>상태</span><select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value as CalendarFilters['status'] }))}><option value="ALL">전체 상태</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
                  <label><span>출처</span><select value={filters.source} onChange={(event) => setFilters((current) => ({ ...current, source: event.target.value as CalendarFilters['source'] }))}><option value="ALL">전체 출처</option>{Object.entries(sourceLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
                  <div className="calendar-toggle-filters"><label><input type="checkbox" checked={filters.mineOnly} onChange={(event) => setFilters((current) => ({ ...current, mineOnly: event.target.checked }))} /> 내 일정만</label><label><input type="checkbox" checked={filters.aiOnly} onChange={(event) => setFilters((current) => ({ ...current, aiOnly: event.target.checked }))} /> AI 추출만</label></div>
                </div>
              )}
              {(activeFilterChips.length > 0 || filters.query) && (
                <div className="calendar-filter-chips">
                  {filters.query && <button onClick={() => setFilters((current) => ({ ...current, query: '' }))}>검색: {filters.query} <X /></button>}
                  {activeFilterChips.map((chip) => <button key={chip.key} onClick={() => removeFilter(chip.key)}>{chip.label} <X /></button>)}
                  <button className="calendar-filter-reset" onClick={() => setFilters(emptyFilters)}>전체 초기화</button>
                </div>
              )}
              <div className="calendar-legend" aria-label="일정 유형 범례">{Object.entries(eventTypeLabels).map(([key, label]) => <span key={key}><i className={`event-dot event-dot--${key.toLowerCase()}`} />{label}</span>)}</div>
              {filteredEvents.length === 0 && (
                <div className="calendar-empty calendar-empty--inline"><ListFilter /><h3>현재 월에 조건과 일치하는 일정이 없습니다.</h3><p>달력에서 날짜를 선택해 등록하거나 필터를 초기화해 보세요.</p><button className="button button--secondary" onClick={() => setFilters(emptyFilters)}>필터 초기화</button></div>
              )}
              <div className="month-calendar" aria-label={`${formatMonthTitle(month)} 월간 캘린더`}>
                  <div className="month-calendar__weekdays">{['월', '화', '수', '목', '금', '토', '일'].map((day, index) => <span key={day} className={index > 4 ? 'is-weekend' : ''}>{day}</span>)}</div>
                  <div className="month-calendar__grid">
                    {days.map((day) => {
                      const dateKey = formatDateKey(day);
                      const dayEvents = filteredEvents.filter((event) => occursOnDate(event, dateKey)).sort((a, b) => a.startAt.localeCompare(b.startAt));
                      const isOtherMonth = day.getMonth() !== month.getMonth();
                      return (
                        <div className={`calendar-day ${isOtherMonth ? 'is-other-month' : ''} ${dateKey === todayKey ? 'is-today' : ''}`} key={dateKey}>
                          <button className="calendar-day__number" onClick={() => openCreate(dateKey)} aria-label={`${dateKey} 일정 등록`}><span>{day.getDate()}</span>{dateKey === todayKey && <small>오늘</small>}</button>
                          <div className="calendar-day__events">
                            {dayEvents.slice(0, 3).map((event) => {
                              const startKey = toEventDateKey(event.startAt);
                              const endKey = toEventDateKey(event.endAt);
                              return (
                                <button
                                  key={event.id}
                                  className={`calendar-event calendar-event--${event.eventType.toLowerCase()} ${event.status === 'CANCELLED' ? 'is-cancelled' : ''} ${startKey !== endKey ? 'is-multi-day' : ''} ${dateKey === startKey ? 'is-range-start' : ''} ${dateKey === endKey ? 'is-range-end' : ''}`}
                                  onClick={() => setSelectedEvent(event)}
                                  title={`${formatEventDateTime(event)} ${event.title}`}
                                >
                                  <i />
                                  <span>{event.allDay ? '종일' : event.startAt.slice(11, 16)}</span>
                                  <strong>{event.title}</strong>
                                  {isAiSource(event) && <em>AI</em>}
                                </button>
                              );
                            })}
                            {dayEvents.length > 3 && <button className="calendar-more" onClick={() => setSelectedDay(dateKey)}>+{dayEvents.length - 3}개 더보기</button>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
              </div>
            </SectionCard>
          </div>
        )}

        {(tab === '일정 후보' || tab === '승인 대기') && (
          <SectionCard title={tab} description="AI가 자동 확정하지 않습니다. 제목·시간·참석자를 검토한 후 승인해 주세요.">
            {visibleCandidates.length ? <div className="schedule-candidate-grid">{visibleCandidates.map((candidate) => (
              <article className="schedule-candidate-card" key={candidate.id}>
                <div className="candidate-card__head"><StatusBadge tone="info">{sourceLabels[candidateSourceToEventSource(candidate.source)]}</StatusBadge><StatusBadge tone={candidate.duplicateRisk === 'LOW' ? 'normal' : 'warning'}>중복 {candidate.duplicateRisk}</StatusBadge></div>
                <h2>{candidate.title}</h2><p>{candidate.description}</p>
                <dl><div><dt>일시</dt><dd>{candidate.startsAt.slice(0, 16).replace('T', ' ')}–{candidate.endsAt.slice(11, 16)}</dd></div><div><dt>부서</dt><dd>{candidate.departmentName}</dd></div><div><dt>참석자</dt><dd>{candidate.attendees.join(', ')}</dd></div></dl>
                <blockquote>{candidate.evidenceSummary}</blockquote>
                <div className="card-actions">
                  {candidate.reviewStatus !== 'APPROVED' && candidate.reviewStatus !== 'REJECTED' ? <><button className="button button--danger" onClick={() => void rejectCandidate(candidate)}><X /> 거절</button><button className="button button--primary" onClick={() => setFormContext({ mode: 'candidate', initial: candidateToForm(candidate), candidate })}><Check /> 검토·승인</button></> : <StatusBadge tone={candidate.reviewStatus === 'APPROVED' ? 'normal' : 'danger'}>{candidate.reviewStatus}</StatusBadge>}
                </div>
              </article>
            ))}</div> : <div className="calendar-empty"><Check /><h3>승인 대기 중인 일정 후보가 없습니다.</h3></div>}
          </SectionCard>
        )}

        {tab === '회의록 분석' && <div className="two-column-grid"><SectionCard title="회의록 입력" description="실제 파일은 전송하지 않고 사전 준비된 Mock 결과만 표시합니다."><label className="field"><span>회의록 텍스트</span><textarea rows={9} defaultValue="[샘플] 7월 25일 오전 10시 30분에 서비스 개선안 리뷰를 진행합니다. 참석자는 박가상, 이가상입니다." /></label><button className="button button--primary" onClick={() => setToast('Mock 회의록 분석 결과를 불러왔습니다.')}><WandSparkles /> Mock 분석 실행</button></SectionCard><SectionCard title="분석 결과"><div className="calendar-source-note"><Sparkles /><span><strong>일정 후보 1건 감지</strong>실제 AI 분석은 2차 연동 범위이며 기존 Mock 후보를 표시합니다.</span></div><button className="button button--secondary" onClick={() => setTab('일정 후보')}>후보 확인</button></SectionCard></div>}

        {tab === '등록 이력' && <SectionCard title="일정 등록 이력" description="현재 브라우저 Mock 저장소의 일정과 후보 처리 상태입니다."><div className="data-table-wrap"><table className="data-table"><thead><tr><th>일정</th><th>일시</th><th>출처</th><th>처리자</th><th>상태</th></tr></thead><tbody>{events.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((event) => <tr key={event.id}><td>{event.title}</td><td>{formatEventDateTime(event)}</td><td>{sourceLabels[event.source]}</td><td>{event.organizerName || '-'}</td><td><StatusBadge tone={statusTone(event.status)}>{statusLabels[event.status]}</StatusBadge></td></tr>)}</tbody></table></div></SectionCard>}
      </PageState>

      <EventFormModal context={formContext} duplicates={duplicates} onClose={closeForm} onSubmit={(value) => void submitForm(value)} onForceSave={() => void forceSave()} onOpenDuplicate={(event) => { setSelectedEvent(event); }} />
      <EventDetail event={selectedEvent} onClose={() => setSelectedEvent(null)} onEdit={(event) => { setSelectedEvent(null); setFormContext({ mode: 'edit', initial: eventToForm(event), event }); }} onCancel={(event) => void cancelEvent(event)} onDelete={(event) => void deleteEvent(event)} />
      <Drawer title={selectedDay ? `${selectedDay} 전체 일정` : '날짜별 일정'} open={!!selectedDay} onClose={() => setSelectedDay(null)}>
        {selectedDay && <><div className="day-event-list">{filteredEvents.filter((event) => occursOnDate(event, selectedDay)).map((event) => <button key={event.id} onClick={() => { setSelectedDay(null); setSelectedEvent(event); }}><i className={`event-dot event-dot--${event.eventType.toLowerCase()}`} /><span><strong>{event.title}</strong><small>{formatEventDateTime(event)} · {eventTypeLabels[event.eventType]}</small></span><ChevronRight /></button>)}</div><button className="button button--primary button--full" onClick={() => { const date = selectedDay; setSelectedDay(null); openCreate(date); }}><Plus /> 이 날짜에 일정 등록</button></>}
      </Drawer>
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </>
  );
}
