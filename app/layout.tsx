import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '../src/styles/tokens.css';
import '../src/styles/global.css';

export const metadata: Metadata = {
  title: 'IWaz Synapse',
  description: '업무 흐름을 스스로 학습하고 연결하는 지능형 자동화 플랫폼, IWaz Synapse'
};

export const viewport: Viewport = { themeColor: '#111868' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body><div id="root">{children}</div></body></html>;
}
