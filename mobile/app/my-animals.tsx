import React from 'react';
import { Redirect } from 'expo-router';

// Your animals now live in the Cards tab. Kept as a redirect so old links
// still land somewhere useful.
export default function MyAnimalsRedirect() {
  return <Redirect href="/cards" />;
}
