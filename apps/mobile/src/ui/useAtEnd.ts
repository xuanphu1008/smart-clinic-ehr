import { useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export function useAtEnd(margin: number) {
  const [atEnd, setAtEnd] = useState(false);
  const seen = useRef({ offset: 0, viewport: 0, content: 0 });

  function update(next: Partial<typeof seen.current>) {
    Object.assign(seen.current, next);
    const { offset, viewport, content } = seen.current;
    setAtEnd(content - offset - viewport < margin);
  }

  const track = {
    scrollEventThrottle: 32,
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => update({ offset: nativeEvent.contentOffset.y }),
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => update({ viewport: nativeEvent.layout.height }),
    onContentSizeChange: (_width: number, content: number) => update({ content }),
  };

  return { atEnd, track };
}
