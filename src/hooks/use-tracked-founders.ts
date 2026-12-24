import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  listTrackedFounders,
  removeFounder,
  saveFounder,
  setFounderStage,
  type FounderProfile,
  type TrackedStage,
} from "@/lib/tracked.functions";

export const TRACKED_KEY = ["tracked-founders"];

export function useTrackedFounders() {
  const list = useServerFn(listTrackedFounders);
  return useQuery({ queryKey: TRACKED_KEY, queryFn: () => list() });
}

export function useTrackedMutations() {
  const qc = useQueryClient();
  const saveFn = useServerFn(saveFounder);
  const stageFn = useServerFn(setFounderStage);
  const removeFn = useServerFn(removeFounder);
  const refresh = () => qc.invalidateQueries({ queryKey: TRACKED_KEY });
  const onError = (err: Error) => toast.error(err.message);

  return {
    save: useMutation({
      mutationFn: (profile: FounderProfile) => saveFn({ data: profile }),
      onSuccess: async (_res, profile) => {
        await refresh();
        toast.success(`${profile.name} saved`);
      },
      onError,
    }),
    setStage: useMutation({
      mutationFn: (v: { founderKey: string; stage: TrackedStage }) =>
        stageFn({ data: { founder_key: v.founderKey, stage: v.stage } }),
      onSuccess: refresh,
      onError,
    }),
    remove: useMutation({
      mutationFn: (founderKey: string) => removeFn({ data: { founder_key: founderKey } }),
      onSuccess: refresh,
      onError,
    }),
  };
}
