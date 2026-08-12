import { useRef, useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { GOLD, GOLD_LT, GOLD_DIM, TEXT2, SURFACE, GARAMOND } from '../lib/theme';

const ITEM_H = 46;
const VISIBLE = 5;
const PICKER_H = ITEM_H * VISIBLE;
const PAD = ITEM_H * 2; // padding so first/last items can center

export const MONTH_ITEMS = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
].map((label, i) => ({ label, value: i + 1 }));

export const DAY_ITEMS = Array.from({ length: 31 }, (_, i) => ({
  label: String(i + 1), value: i + 1,
}));

export const YEAR_ITEMS = Array.from({ length: 91 }, (_, i) => ({
  label: String(1920 + i), value: 1920 + i,
}));

// Default starting index so the wheel opens near 1985
export const DEFAULT_YEAR_IDX = 65;

export default function WheelPicker({ items, selectedIndex = 0, onSelect, flex = 1 }) {
  const ref = useRef(null);
  const [liveIdx, setLiveIdx] = useState(selectedIndex);

  useEffect(() => {
    const t = setTimeout(() => {
      ref.current?.scrollTo({ y: selectedIndex * ITEM_H, animated: false });
    }, 80);
    return () => clearTimeout(t);
  }, [selectedIndex]);

  function snapTo(e) {
    const rawY = e.nativeEvent.contentOffset.y;
    const idx = Math.max(0, Math.min(Math.round(rawY / ITEM_H), items.length - 1));
    if (idx !== liveIdx) {
      setLiveIdx(idx);
      onSelect(idx);
    }
  }

  return (
    <View style={[styles.wrap, { flex }]}>
      {/* Selection band */}
      <View pointerEvents="none" style={styles.band} />
      {/* Fade masks */}
      <View pointerEvents="none" style={[styles.mask, styles.maskTop]} />
      <View pointerEvents="none" style={[styles.mask, styles.maskBot]} />

      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        onMomentumScrollEnd={snapTo}
        onScrollEndDrag={snapTo}
        contentContainerStyle={{ paddingVertical: PAD }}
        scrollEventThrottle={16}
      >
        {items.map((item, i) => {
          const dist = Math.abs(i - liveIdx);
          const selected = dist === 0;
          return (
            <View key={i} style={styles.item}>
              <Text style={[
                styles.itemText,
                selected && styles.itemTextSelected,
                dist === 1 && styles.itemTextNear,
                dist >= 2 && styles.itemTextFar,
              ]}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: PICKER_H,
    overflow: 'hidden',
    backgroundColor: SURFACE,
  },
  band: {
    position: 'absolute',
    left: 0, right: 0,
    top: PAD,
    height: ITEM_H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: GOLD,
    zIndex: 1,
  },
  mask: {
    position: 'absolute',
    left: 0, right: 0,
    height: PAD,
    zIndex: 1,
    pointerEvents: 'none',
  },
  maskTop: { top: 0, backgroundColor: 'transparent' },
  maskBot: { bottom: 0, backgroundColor: 'transparent' },
  item: { height: ITEM_H, justifyContent: 'center', alignItems: 'center' },
  itemText: { fontFamily: GARAMOND, fontSize: 14, color: GOLD_DIM, opacity: 0.4 },
  itemTextSelected: { fontSize: 18, color: GOLD_LT, opacity: 1 },
  itemTextNear: { fontSize: 15, opacity: 0.7, color: GOLD_DIM },
  itemTextFar: { opacity: 0.25 },
});
