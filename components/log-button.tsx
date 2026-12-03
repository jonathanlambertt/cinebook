import { router } from "expo-router";
import Plus from "lucide-react-native/icons/plus";
import { StyleSheet, Text } from "react-native";

import { MovieActionButton } from "@/components/movie-action-button";
import {
  fontFamily,
  fontSize,
  iconSize,
  letterSpacing,
} from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

type LogButtonProps = {
  movieId: number;
};

/** Opens the log form for a movie, skipping the log flow's search. */
export function LogButton({ movieId }: LogButtonProps) {
  const { theme } = useTheme();

  const handlePress = () =>
    router.push({ pathname: "/log/[id]", params: { id: movieId } });

  return (
    <MovieActionButton onPress={handlePress}>
      <Plus color={theme.text} size={iconSize.md} />
      <Text style={[styles.label, { color: theme.text }]}>Log this movie</Text>
    </MovieActionButton>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    letterSpacing: letterSpacing.wide,
  },
});
