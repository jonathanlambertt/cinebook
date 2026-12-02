import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { backdrop, backdropAspectRatio, spacing } from "@/constants/theme";
import { backdropUrl } from "@/lib/tmdb";

type BackdropProps = {
  /** Null shows a blank, dark backdrop. */
  backdropPath: string | null;
};

/**
 * A movie's full-width image along the top of its screen, behind the status
 * bar. Decorative, so it's hidden from screen readers.
 */
export function Backdrop({ backdropPath }: BackdropProps) {
  const insets = useSafeAreaInsets();

  return (
    <View aria-hidden style={styles.backdrop}>
      {backdropPath !== null && (
        <Image
          source={backdropUrl(backdropPath)}
          contentFit="cover"
          style={styles.image}
        />
      )}
      {/* Keeps the status bar readable over bright images. */}
      <View style={[styles.shade, { height: insets.top + spacing.lg }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    width: "100%",
    aspectRatio: backdropAspectRatio,
    backgroundColor: backdrop.background,
  },
  image: {
    ...StyleSheet.absoluteFill,
  },
  shade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundImage: `linear-gradient(to bottom, ${backdrop.shade}, ${backdrop.shadeEnd})`,
    pointerEvents: "none",
  },
});
