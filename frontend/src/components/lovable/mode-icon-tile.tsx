import type { ReactNode } from "react";
import { View } from "react-native";
import { withAlpha } from "@/src/visual/lovable";

/** Chrono libre's original translucent tile, shared by every mode. */
export function ModeIconTile({ color, children }: { color: string; children: ReactNode }) {
  return <View style={{ width: 46, height: 46, borderRadius: 14, borderWidth: 1,
    borderColor: withAlpha(color, .35), backgroundColor: withAlpha(color, .16),
    alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{children}</View>;
}
