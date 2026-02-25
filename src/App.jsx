import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

function App() {
  const [apiStatus, setApiStatus] = useState('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchHello = async () => {
      setApiStatus('loading');
      try {
        const response = await fetch(`${API_URL}/api/hello`);
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const data = await response.json();
        setMessage(data.message || 'Connected to API.');
        setApiStatus('success');
      } catch (error) {
        setApiStatus('error');
        setMessage(error.message || 'Could not connect to API.');
      }
    };

    fetchHello();
  }, []);

  return (
    <main className="app">
      <section className="card">
        <h1>Puente Frontend Scaffold</h1>
        <p>Frontend is running. Next step is connecting live lesson features.</p>

        <h2>API Hello Check</h2>
        <p>
          <strong>API URL:</strong> <code>{API_URL}</code>
        </p>
        <p>
          <strong>Status:</strong> {apiStatus}
        </p>
        <p>
          <strong>Message:</strong> {message || 'Waiting for response...'}
        </p>
      </section>
    </main>
  );
}

export default App;
