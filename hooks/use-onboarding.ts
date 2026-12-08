import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useSession } from "@/hooks/use-session";
import { finishOnboarding, getOnboarded } from "@/lib/onboarding";

const onboardedKey = (userId: string | undefined) => ["onboarded", userId];

/**
 * Whether the signed-in user has finished onboarding. Undefined while it loads
 * or when signed out.
 */
export function useOnboarded(): boolean | undefined {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: onboardedKey(userId),
    queryFn: ({ signal }) => {
      if (userId === undefined) throw new Error("Not signed in");
      return getOnboarded(userId, signal);
    },
    enabled: userId !== undefined,
    // It changes only through useFinishOnboarding, which updates it.
    staleTime: Infinity,
  }).data;
}

/**
 * Marks onboarding done, which closes it: the root layout's guards open the
 * rest of the app. Even if saving fails, so no one is stuck in it; then it
 * opens again next launch.
 */
export function useFinishOnboarding() {
  const queryClient = useQueryClient();
  const { session } = useSession();

  return useMutation({
    mutationFn: finishOnboarding,
    onSettled: () => {
      queryClient.setQueryData(onboardedKey(session?.user.id), true);
    },
  });
}
