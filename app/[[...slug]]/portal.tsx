'use client';

import dynamic from 'next/dynamic';

const Portal = dynamic(() => import('../../src/Portal'), { ssr: false });

export default Portal;
