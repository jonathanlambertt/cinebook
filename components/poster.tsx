import { Image } from "expo-image";
import Film from "lucide-react-native/icons/film";
import { StyleSheet, View } from "react-native";

import {
  iconSize,
  iconStrokeWidth,
  posterAspectRatio,
  type PosterSize,
  posterWidth,
  radius,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { posterUrl } from "@/lib/tmdb";

type PosterProps = {
  /** Null shows a blank poster with a film icon. */
  posterPath: string | null;
  /**
   * Defaults to the size for lists. "fill" takes the width of its container,
   * e.g. a column of a grid.
   */
  size?: PosterSize | "fill";
};

/**
 * A movie poster. Hidden from screen readers: always show it beside the movie's
 * title, or give whatever contains it the title as its label.
 */
export function Poster({ posterPath, size = "sm" }: PosterProps) {
  const { theme } = useTheme();
  const fill = size === "fill";

  return (
    <View
      aria-hidden
      style={[
        styles.poster,
        {
          width: fill ? "100%" : posterWidth[size],
          backgroundColor: theme.poster,
        },
      ]}
    >
      {posterPath === null ? (
        <Film
          color={theme.textSubtle}
          // A large icon crowds the smallest poster.
          size={size === "xs" ? iconSize.sm : iconSize.lg}
          strokeWidth={iconStrokeWidth.thin}
        />
      ) : (
        <Image
          // A grid column can be wider than any of the fixed sizes.
          source={posterUrl(posterPath, fill)}
          contentFit="cover"
          // Keeps posters from blinking as rows scroll out of view and back.
          cachePolicy="memory-disk"
          style={styles.image}
        />
      )}
      {/* Over the image, so it's drawn the same on iOS and Android. */}
      <View
        style={[
          styles.border,
          // Large posters overlap a backdrop, so they need a clearer edge.
          { borderColor: size === "lg" ? theme.borderStrong : theme.border },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  poster: {
    alignItems: "center",
    justifyContent: "center",
    aspectRatio: posterAspectRatio,
    borderRadius: radius.sm,
  },
  image: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.sm,
  },
  border: {
    ...StyleSheet.absoluteFill,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.sm,
    pointerEvents: "none",
  },
});
