import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { InviteForm } from '@/components/InviteForm';

// Deep link: wanderling://invite/<code> pre-fills the code.
export default function InviteLink() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <InviteForm initialCode={String(code ?? '')} />;
}
