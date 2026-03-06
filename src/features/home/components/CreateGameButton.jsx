// button module for the home screen buttons
// creates game and directs to page
// or if join

function CreateGameButton(props) {
    let socket = props.socket
    // handle click
    function handleClick() {

        //connect to server and create game
        socket.connect()
        // PLEASE ONLY DO IT ONCE PLS
        socket.emit('reqCreate', props.gameType)

        // open loteria gamelobby
        props.onOpenGame()
    }

    return(
        <button type="button" className="feature-card" onClick={handleClick}>
            <h2>{props.title}</h2>
            <p>{props.subtitle}</p>
        </button>
    )
}

export default CreateGameButton