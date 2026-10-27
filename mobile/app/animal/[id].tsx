import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

// The animal profile now lives in the tracking screen's About tab. Kept as a
// redirect so old links and deep links still land somewhere useful.
export default function AnimalRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/journey/${id}`} />;
}
