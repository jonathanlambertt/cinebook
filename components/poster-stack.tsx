import { StyleSheet, View } from "react-native";

import { Poster } from "@/components/poster";
import { posterStackOffset, posterWidth } from "@/constants/theme";

type PosterStackProps = {
  /** The first goes in front, on the left, with the rest behind it. */
  posterPaths: readonly (string | null)[];
};

/**
 * A few of the smallest posters overlapping, to stand for several movies. As
 * tall as one poster, and lines up on the right with a poster on its own.
 * Hidden from screen readers, like Poster: say what it stands for beside it.
 */
export function PosterStack({ posterPaths }: PosterStackProps) {
  return (
    <View style={styles.stack}>
      {posterPaths.map((posterPath, index) => (
        <View
          // Two movies can both have no poster, and the order never changes.
          key={index}
          style={[
            { zIndex: posterPaths.length - index },
            index > 0 && styles.behind,
          ]}
        >
          <Poster posterPath={posterPath} size="xs" />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    flexDirection: "row",
  },
  behind: {
    marginLeft: posterStackOffset - posterWidth.xs,
  },
});
