import { router } from "expo-router";
import type { ReactElement } from "react";
import { FlatList, Keyboard, Pressable, StyleSheet, View } from "react-native";

import { Poster } from "@/components/poster";
import {
  maxContentWidth,
  posterGrid,
  type PosterGridSize,
  pressedOpacity,
  spacing,
} from "@/constants/theme";
import type { Movie } from "@/lib/tmdb";

type PosterGridProps = {
  movies: Movie[];
  /** "lg" has fewer, larger posters. */
  size: PosterGridSize;
  /** Scrolls with the grid, above it. */
  header?: ReactElement;
  /** Shown in place of the grid when there are no movies. */
  empty?: ReactElement;
  /** Called when a poster is tapped, in place of opening its movie's screen. */
  onSelect?: (movie: Movie) => void;
};

/** A blank cell, so a short last row's posters keep the width of the rest. */
type Gap = { gap: true; key: string };

/**
 * A scrolling grid of movie posters. Tapping a poster opens the movie's
 * screen, unless given `onSelect`.
 */
export function PosterGrid({
  movies,
  size,
  header,
  empty,
  onSelect,
}: PosterGridProps) {
  const { columns, gap } = posterGrid[size];
  const shortBy = (columns - (movies.length % columns)) % columns;
  const cells: (Movie | Gap)[] = [
    ...movies,
    ...Array.from({ length: shortBy }, (_, i) => ({
      gap: true as const,
      key: `gap-${i}`,
    })),
  ];

  return (
    <FlatList
      // numColumns can't change on a mounted list.
      key={columns}
      data={cells}
      keyExtractor={(cell) => ("gap" in cell ? cell.key : String(cell.id))}
      renderItem={({ item }) =>
        "gap" in item ? (
          <View style={styles.cell} />
        ) : (
          <GridPoster movie={item} onSelect={onSelect} />
        )
      }
      numColumns={columns}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      // A search bar can be focused above the grid.
      keyboardDismissMode="on-drag"
      // Otherwise the first tap on a poster only closes the keyboard.
      keyboardShouldPersistTaps="handled"
      style={styles.list}
      contentContainerStyle={styles.listContent}
      columnWrapperStyle={{ gap, marginBottom: gap }}
    />
  );
}

type GridPosterProps = Pick<PosterGridProps, "onSelect"> & {
  movie: Movie;
};

/** A poster that fills its share of a row, and opens its movie's screen. */
export function GridPoster({ movie, onSelect }: GridPosterProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={movie.title}
      onPress={() => {
        // So a search bar doesn't keep focus behind the movie's screen.
        Keyboard.dismiss();
        if (onSelect) {
          onSelect(movie);
        } else {
          router.push({ pathname: "/movie/[id]", params: { id: movie.id } });
        }
      }}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
    >
      <Poster posterPath={movie.posterPath} size="fill" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  listContent: {
    alignSelf: "center",
    width: "100%",
    // The side padding doesn't count toward the maximum width, so the grid
    // lines up with the screen's header.
    maxWidth: maxContentWidth + spacing.md * 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    // The last row's margin adds to this.
    paddingBottom: spacing.sm,
    // So an EmptyState passed as `empty` can center itself in the grid.
    flexGrow: 1,
  },
  // Equal columns.
  cell: {
    flex: 1,
  },
  pressed: {
    opacity: pressedOpacity,
  },
});
