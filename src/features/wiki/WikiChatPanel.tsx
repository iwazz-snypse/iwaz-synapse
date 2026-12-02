import { Bot, FileText, LoaderCircle, Send, Square, UserRound } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { SectionCard, StatusBadge } from '../../components/ui';
import { askWikiChat, WikiChatRequestError } from '../../services/wikiChatClient';
import type { WikiChatHistoryMessage, WikiChatResponse } from './types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  response?: WikiChatResponse;
}

const maxQuestionLength = 500;

const suggestedQuestions = [
  '주4.5일제 운영정책 변경 내용을 알려줘',
  '전사 자산 및 장비 현황 조사는 어떻게 진행해?',
  '초과근로와 대체휴가는 어떻게 신청해?',
  'AI 도구 지원 관련 공지를 찾아줘',
  '다우오피스 캘린더 일정 등록 기준을 알려줘'
];

function toHistory(messages: ChatMessage[]): WikiChatHistoryMessage[] {
  return messages.slice(-8).map((message) => ({
    role: message.role,
    content: message.content,
    sourceDocumentIds: message.response?.sources.map((source) => source.documentId)
  }));
}

function confidenceLabel(response: WikiChatResponse) {
  if (response.confidence === 'grounded') return '위키 근거';
  if (response.confidence === 'clarify') return '질문 확인';
  return '답변 제한';
}

export function WikiChatPanel() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  useLayoutEffect(() => {
    const input = questionRef.current;
    const transcript = messagesRef.current;
    if (!input || !transcript) return;

    const wasAtBottom = transcript.scrollHeight - transcript.clientHeight - transcript.scrollTop <= 2;
    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight + input.offsetHeight - input.clientHeight}px`;
    if (wasAtBottom) transcript.scrollTop = transcript.scrollHeight;
  }, [question]);

  useLayoutEffect(() => {
    const transcript = messagesRef.current;
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [messages, loading, error]);

  const submitQuestion = async (nextQuestion: string) => {
    const trimmed = nextQuestion.trim();
    if (!trimmed || loading) return;
    const userMessage: ChatMessage = { id: `user-${Date.now()}`, role: 'user', content: trimmed };
    const history = toHistory(messages);
    const controller = new AbortController();
    abortRef.current = controller;
    setMessages((current) => [...current, userMessage]);
    setQuestion('');
    setError(null);
    setLoading(true);
    try {
      const response = await askWikiChat(trimmed, history, controller.signal);
      setMessages((current) => [...current, {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        response
      }]);
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return;
      setError(requestError instanceof WikiChatRequestError
        ? requestError.message
        : '답변을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setLoading(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  const onQuestionKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  };

  return <>
    <SectionCard title="챗봇" description="사내 위키를 기반으로 규정과 업무 절차를 안내합니다.">
      <div className="chat-shell wiki-chat-shell">
        <div className="wiki-chat-messages" ref={messagesRef} role="log" aria-label="위키 챗봇 대화" tabIndex={0}>
          <div className="chat-message chat-message--assistant"><Bot/><div><strong>위키 안내</strong><p>확인하려는 업무를 자연스럽게 질문해 주세요. 현재 적용 중인 문서를 우선 확인해 안내합니다.</p></div></div>
          {messages.map((message) => message.role === 'user'
            ? <div className="chat-message chat-message--user" key={message.id}><UserRound/><div><strong>나</strong><p>{message.content}</p></div></div>
            : <div className="chat-message chat-message--assistant" key={message.id}><Bot/><div><strong>위키 안내</strong>{message.response && <StatusBadge tone={message.response.confidence === 'grounded' ? 'normal' : 'warning'}>{confidenceLabel(message.response)}</StatusBadge>}<p className="wiki-chat-answer">{message.content}</p>{message.response?.sources.length ? <div className="source-list"><small>참고한 위키</small>{message.response.sources.map((source) => <Link key={source.documentId} to={source.detailUrl}><FileText/><span><strong>{source.title}</strong><small>{source.category} · v{source.version} · {source.status === 'CURRENT' ? '현재 적용' : '이전 버전'}</small><small>{source.department} · 시행 {source.effectiveAt} · 원문 보기</small></span></Link>)}</div> : null}</div></div>
          )}
          {loading && <div className="chat-message chat-message--assistant wiki-chat-loading"><Bot/><div><strong>위키 안내</strong><p><LoaderCircle aria-hidden="true"/> 관련 위키를 확인하고 답변을 정리하고 있습니다.</p></div></div>}
          {error && <div className="chat-message chat-message--assistant"><Bot/><div><strong>위키 안내</strong><StatusBadge tone="danger">오류</StatusBadge><p>{error}</p></div></div>}
        </div>
        <form className="chat-input" onSubmit={onSubmit}>
          <textarea
            ref={questionRef}
            rows={1}
            value={question}
            maxLength={maxQuestionLength}
            readOnly={loading}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={onQuestionKeyDown}
            placeholder="위키에서 확인할 내용을 질문하세요"
            aria-label="질문 입력"
          />
          {loading
            ? <button type="button" className="button button--secondary" onClick={() => abortRef.current?.abort()}><Square/> 중지</button>
            : <button type="submit" className="button button--primary" disabled={!question.trim()}><Send/> 질문하기</button>}
        </form>
      </div>
    </SectionCard>
    <aside className="wiki-sidebar wiki-chat-sidebar">
      <SectionCard className="wiki-chat-suggestions" title="이런 내용을 물어보세요">
        <select
          aria-label="추천 질문으로 질문하기"
          value=""
          disabled={loading}
          onChange={(event) => void submitQuestion(event.currentTarget.value)}
        >
          <option value="" disabled>추천 질문 선택</option>
          {suggestedQuestions.map((suggestion) => <option key={suggestion} value={suggestion}>{suggestion}</option>)}
        </select>
      </SectionCard>
      <SectionCard className="wiki-chat-rules" title="답변 기준"><div className="grounding-rules"><p>게시된 위키 원문에 근거가 있을 때만 답변합니다.</p><span><strong>적용 버전 표시</strong><small>문서 버전과 시행일을 함께 확인합니다.</small></span><span><strong>원문 우선</strong><small>답변에서 연결된 상세 페이지로 바로 이동할 수 있습니다.</small></span><span><strong>근거 부족 안내</strong><small>확인되지 않은 내용은 임의로 안내하지 않습니다.</small></span></div></SectionCard>
    </aside>
  </>;
}
