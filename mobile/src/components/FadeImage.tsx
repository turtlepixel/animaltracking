import React, { useRef } from 'react';
import { Animated, type ImageProps } from 'react-native';

/**
 * Drop-in replacement for Image that fades in once loaded, so photos don't pop
 * onto the screen. Give the parent (or `style`) a background colour to act as
 * the placeholder.
 */
export function FadeImage({ style, onLoad, ...rest }: ImageProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  return (
    <Animated.Image
      {...rest}
      style={[style, { opacity }]}
      onLoad={(e) => {
        Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: true }).start();
        onLoad?.(e);
      }}
    />
  );
}
