import { useSyncExternalStore } from "react";
import type { DrawEditor, DrawState } from "@/lib/draw/editor";

export const useDrawState = (editor: DrawEditor): DrawState => useSyncExternalStore(editor.subscribe, editor.getState, editor.getState);
