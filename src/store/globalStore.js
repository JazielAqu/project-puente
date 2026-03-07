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
                        console.log(draft.gameData, data)
                        draft.gameData = data
                    },
                    false,
                    'setGameData'
                ),
                clearGameData: () => set(
                    (draft) => {
                        draft.gameData = undefined
                    },
                    false,
                    'clearGameData'
                ),
}))))

export default useStore
