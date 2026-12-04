'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import ProgressAnalyticsView from '@/components/ProgressAnalyticsView';

export default function AnalyticsPage() {
  const router = useRouter();
  return (
    <ProgressAnalyticsView
      onNavigateToSection={(sec) => router.push(`/dashboard?tab=${sec}`)}
    />
  );
}
