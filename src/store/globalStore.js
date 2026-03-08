// implementing zustand global store for gameData 
// so i can access it within different pages/services
// w/o props drilling

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

const useStore = create(
    devtools(
        immer(
            (set) => ({
                gameData: undefined,
                setGameData: (data) => set(
                    (draft) => {
                        draft.gameData = data
                    },
                    false,
                    'setGameData'
                ),
                cLSession: undefined,
                setCLSession: (data) => set(
                    (draft) => {
                        draft.cLSession = data
                    },
                    false,
                    'setCLSession'
                )
}))))

export default useStore
