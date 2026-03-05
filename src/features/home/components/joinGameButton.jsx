// basically the same as CreateGameButton
// but no create room socket call

function JoinGameButton(props) {
    // handle click
    function handleClick() {

        // doesn't need to connect to server just yet
        // open gamelobby
        props.onOpenGame()
    }

    return(
        <button type="button" className="feature-card" onClick={handleClick}>
            <h2>{props.title}</h2>
            <p>{props.subtitle}</p>
        </button>
    )
}

export default JoinGameButton