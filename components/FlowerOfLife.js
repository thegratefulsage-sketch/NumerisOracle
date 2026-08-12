import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

export default function FlowerOfLife({ size = 110 }) {
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 30000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const rotate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // All coordinates from Android SVG viewBox="0 0 120 120"
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate }] }}>
      <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
        <Defs>
          <LinearGradient id="fol1" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#fff8c0" />
            <Stop offset="50%" stopColor="#ffd700" />
            <Stop offset="100%" stopColor="#cc8800" />
          </LinearGradient>
        </Defs>

        {/* Outer dashed boundary */}
        <Circle cx="60" cy="60" r="56" stroke="url(#fol1)" strokeWidth="0.7" opacity="0.35" strokeDasharray="3 2" />
        {/* Second boundary */}
        <Circle cx="60" cy="60" r="47" stroke="url(#fol1)" strokeWidth="0.4" opacity="0.2" />

        {/* Flower of Life core — center circle (glowing) */}
        <Circle cx="60" cy="60" r="18.5" stroke="url(#fol1)" strokeWidth="2.2" opacity="0.3" />
        <Circle cx="60" cy="60" r="18" stroke="url(#fol1)" strokeWidth="1.1" opacity="1" />

        {/* 6 petal circles */}
        <Circle cx="60"    cy="42"    r="18" stroke="url(#fol1)" strokeWidth="1" opacity="0.95" />
        <Circle cx="75.59" cy="51"    r="18" stroke="url(#fol1)" strokeWidth="1" opacity="0.95" />
        <Circle cx="75.59" cy="69"    r="18" stroke="url(#fol1)" strokeWidth="1" opacity="0.95" />
        <Circle cx="60"    cy="78"    r="18" stroke="url(#fol1)" strokeWidth="1" opacity="0.95" />
        <Circle cx="44.41" cy="69"    r="18" stroke="url(#fol1)" strokeWidth="1" opacity="0.95" />
        <Circle cx="44.41" cy="51"    r="18" stroke="url(#fol1)" strokeWidth="1" opacity="0.95" />

        {/* Outer ring of 6 circles */}
        <Circle cx="60"    cy="24"    r="18" stroke="url(#fol1)" strokeWidth="0.5" opacity="0.45" />
        <Circle cx="91.18" cy="42"    r="18" stroke="url(#fol1)" strokeWidth="0.5" opacity="0.45" />
        <Circle cx="91.18" cy="78"    r="18" stroke="url(#fol1)" strokeWidth="0.5" opacity="0.45" />
        <Circle cx="60"    cy="96"    r="18" stroke="url(#fol1)" strokeWidth="0.5" opacity="0.45" />
        <Circle cx="28.82" cy="78"    r="18" stroke="url(#fol1)" strokeWidth="0.5" opacity="0.45" />
        <Circle cx="28.82" cy="42"    r="18" stroke="url(#fol1)" strokeWidth="0.5" opacity="0.45" />

        {/* Glowing center dot */}
        <Circle cx="60" cy="60" r="2.5" fill="url(#fol1)" opacity="0.9" />
        <Circle cx="60" cy="60" r="4"   fill="url(#fol1)" opacity="0.25" />

        {/* 6 petal-center dots */}
        <Circle cx="60"    cy="42"    r="1.5" fill="url(#fol1)" opacity="0.7" />
        <Circle cx="75.59" cy="51"    r="1.5" fill="url(#fol1)" opacity="0.7" />
        <Circle cx="75.59" cy="69"    r="1.5" fill="url(#fol1)" opacity="0.7" />
        <Circle cx="60"    cy="78"    r="1.5" fill="url(#fol1)" opacity="0.7" />
        <Circle cx="44.41" cy="69"    r="1.5" fill="url(#fol1)" opacity="0.7" />
        <Circle cx="44.41" cy="51"    r="1.5" fill="url(#fol1)" opacity="0.7" />
      </Svg>
    </Animated.View>
  );
}
