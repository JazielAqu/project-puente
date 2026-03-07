// button module for the home screen buttons
// creates game and directs to page
// or if join
import GameCard from './GameCard.jsx'

function CreateGameButton(props) {
    let socket = props.socket
    // handle click
    function handleStart() {

        //connect to server and create game
        socket.connect()
        // PLEASE ONLY DO IT ONCE PLS
        socket.emit('reqCreate', props.gameType)

        // open loteria gamelobby
        props.onOpenGame()
    }

    return <GameCard icon={props.icon} title={props.title} description={props.subtitle} onStart={handleStart} onJoin={props.onJoin}/>
}

export default CreateGameButton