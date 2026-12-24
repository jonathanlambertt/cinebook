import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { Alert } from "react-native";

import { RateForm } from "@/components/rate-form";
import { openJoin } from "@/components/require-sign-in";
import { useGuestRating, useGuestRatings } from "@/hooks/use-guest-ratings";
import { useMyRating, useSetRating } from "@/hooks/use-ratings";
import { useSession } from "@/hooks/use-session";
import { track } from "@/lib/analytics";
import { goBack } from "@/lib/go-back";
import {
  getGuestState,
  markGuestPrompted,
  MAX_GUEST_RATINGS,
  removeGuestRating,
  setGuestRating,
} from "@/lib/guest-ratings";
import { formatRating } from "@/lib/rating-scale";
import { showToast } from "@/lib/toast";

/**
 * Rates a movie, as a modal over its screen (RateForm). Closes once saved, and
 * a toast says so. Signed out, the rating is kept on the phone, for up to
 * MAX_GUEST_RATINGS movies, and the last one opens the join sheet, once, to
 * save them to an account.
 */
export default function RateScreen() {
  const { id } = useLocalSearchParams<"/rate/[id]">();
  const { session } = useSession();
  const movieId = Number(id);

  return session ? (
    <MemberRateScreen movieId={movieId} />
  ) : (
    <GuestRateScreen movieId={movieId} />
  );
}

/** Closes the screen and says the rating is saved. */
function finish(rating: number) {
  goBack();
  showToast(`Rated ${formatRating(rating)}`);
}

function MemberRateScreen({ movieId }: { movieId: number }) {
  const { data: savedRating } = useMyRating(movieId);
  const setRating = useSetRating(movieId);

  const save = (value: number | null) => {
    if (setRating.isPending) return;
    setRating.mutate(value, {
      onSuccess: () => {
        if (value === null) {
          goBack();
          return;
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        finish(value);
      },
      onError: () => {
        Alert.alert(
          value === null
            ? "Couldn't remove your rating"
            : "Couldn't save your rating",
          "Check your connection and try again.",
        );
      },
    });
  };

  return (
    <RateForm
      movieId={movieId}
      savedRating={savedRating ?? null}
      saving={setRating.isPending && setRating.variables !== null}
      onSave={save}
      onRemove={() => save(null)}
    />
  );
}

function GuestRateScreen({ movieId }: { movieId: number }) {
  const savedRating = useGuestRating(movieId);
  const { ratings } = useGuestRatings();

  const save = (rating: number) => {
    if (!setGuestRating(movieId, rating)) {
      // One movie too many. The movie screen stops this first, so only a link
      // straight here gets this far.
      openJoin("rate", { replace: true });
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const guest = getGuestState();
    track("Guest Rating Made", {
      movie_id: movieId,
      rating,
      guest_rating_count: guest.ratings.length,
      is_change: savedRating !== null,
    });

    if (guest.ratings.length === MAX_GUEST_RATINGS && !guest.prompted) {
      markGuestPrompted();
      // In this screen's place, and with no toast, which would be under it.
      openJoin("save_ratings", { replace: true });
    } else {
      finish(rating);
    }
  };

  const note =
    savedRating !== null
      ? "Saved on this phone until you sign up."
      : ratings.length < MAX_GUEST_RATINGS
        ? `Rating ${ratings.length + 1} of ${MAX_GUEST_RATINGS} without an account`
        : `You've used your ${MAX_GUEST_RATINGS} ratings. Sign up to rate more.`;

  return (
    <RateForm
      movieId={movieId}
      savedRating={savedRating}
      note={note}
      onSave={save}
      onRemove={() => {
        removeGuestRating(movieId);
        goBack();
      }}
    />
  );
}
