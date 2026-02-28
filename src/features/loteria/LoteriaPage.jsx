function LoteriaPage({ onBackHome }) {
  return (
    <main className="app">
      <section className="card">
        <h1>Loteria Multiplayer</h1>
        <p>This is a placeholder page for the loteria game team.</p>
        <button type="button" className="button" onClick={onBackHome}>
          Back to Home
        </button>
      </section>
    </main>
  );
}

export default LoteriaPage;
