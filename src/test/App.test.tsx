import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { SearchInput } from '../components/ui';

describe('IWaz Synapse prototype', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the six primary navigation items', () => {
    render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    const navigation = within(screen.getByRole('navigation', { name: '주 메뉴' }));
    ['대시보드', '일정·회의록', '인프라 관리', '사내위키', 'AI 워크스페이스', '개발 지원'].forEach((label) => {
      expect(navigation.getByRole('link', { name: label })).toBeInTheDocument();
    });
  });

  it('opens the notification drawer', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: /알림 4개/ }));
    expect(screen.getByRole('dialog', { name: '알림 센터' })).toBeInTheDocument();
  });

  it('uses the provided logo and displays the redesigned header controls', () => {
    render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    expect(screen.getByRole('img', { name: 'IWaz Synapse' })).toHaveAttribute('src', '/iwaz-synapse-logo.png');
    const headerActions = document.querySelector('.header-actions');
    expect(headerActions).not.toBeNull();
    expect(within(headerActions as HTMLElement).getAllByRole('button')).toHaveLength(3);
    expect(within(headerActions as HTMLElement).getByRole('button', { name: /테마 선택/ })).toBeInTheDocument();
    expect(within(headerActions as HTMLElement).getByRole('button', { name: '마이페이지' })).toBeInTheDocument();
  });

  it('offers System, Light and Dark themes from the header', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/dashboard']}><App /></MemoryRouter>);
    await user.click(screen.getByRole('button', { name: /테마 선택/ }));
    expect(screen.getByRole('menuitemradio', { name: /Light 밝음/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: /Dark 어두움/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: /System 시스템 설정/ })).toBeInTheDocument();
    await user.click(screen.getByRole('menuitemradio', { name: /Dark 어두움/ }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('iwaz-synapse-theme')).toBe('dark');
  });

  it('updates search input and clears it', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<SearchInput value="" onChange={onChange} placeholder="검색" />);
    await user.type(screen.getByPlaceholderText('검색'), '서버');
    expect(onChange).toHaveBeenCalled();
    rerender(<SearchInput value="서버" onChange={onChange} placeholder="검색" />);
    await user.click(screen.getByRole('button', { name: '검색어 지우기' }));
    expect(onChange).toHaveBeenLastCalledWith('');
  });
});
