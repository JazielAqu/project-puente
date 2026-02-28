function CoLearningPage({ onBackHome }) {
  return (
    <main className="app">
      <section className="card">
        <h1>Co-learning Lesson</h1>
        <p>This is a placeholder page for the language lesson team.</p>
        <button type="button" className="button" onClick={onBackHome}>
          Back to Home
        </button>
      </section>
    </main>
  );
}

export default CoLearningPage;
