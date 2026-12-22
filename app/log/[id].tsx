import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { Alert } from "react-native";

import { LogForm } from "@/components/log-form";
import { useCloseLog } from "@/hooks/use-close-log";
import { useHasLogged, useLogMovie } from "@/hooks/use-logs";
import { useMovieDetails } from "@/hooks/use-movies";
import type { LogDetails } from "@/lib/logs";
import { showToast } from "@/lib/toast";

/**
 * Logs a watch of a movie, as the log flow's second step or straight from the
 * movie's screen. Rewatch starts on for a movie you've logged before. Saving a
 * rating also makes it your rating of the movie. Then it closes the log flow
 * and a toast says it's logged.
 */
export default function LogFormScreen() {
  const closeLog = useCloseLog();
  const { id } = useLocalSearchParams<"/log/[id]">();
  const movieId = Number(id);
  const { data: movie } = useMovieDetails(movieId);
  const { data: loggedBefore } = useHasLogged(movieId);
  const logMovie = useLogMovie(movieId);

  const save = (details: LogDetails) =>
    logMovie.mutate(details, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        closeLog();
        showToast(movie ? `Logged ${movie.title}` : "Movie logged");
      },
      onError: () => {
        Alert.alert(
          "Couldn't log this movie",
          "Check your connection and try again.",
        );
      },
    });

  return (
    <LogForm
      movie={movie}
      defaultRewatch={loggedBefore}
      submitLabel="Log movie"
      saving={logMovie.isPending}
      onSave={save}
      onClose={closeLog}
    />
  );
}
